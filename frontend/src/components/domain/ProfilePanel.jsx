'use client';

import { useEffect, useId, useState } from 'react';
import { useRouter } from 'next/navigation';
import Card from '../common/Card';
import Input from '../common/Input';
import Button from '../common/Button';
import Modal from '../common/Modal';
import Notification from '../common/Notification';
import StatusBadge from '../common/StatusBadge';
import { getAccessToken } from '../../apiService/apiClient';
import { uploadFileApi } from '../../apiService/uploadApi';
import './ProfilePanel.css';

function normalizeTenDigitContact(value) {
  return String(value || '')
    .replace(/\D/g, '')
    .slice(-10);
}

function getInitials(name) {
  const parts = String(name || 'U')
    .trim()
    .split(/\s+/);
  return parts
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() || '')
    .join('') || 'U';
}

function ProfilePanel({
  profile,
  role = 'customer',
  isAuthenticated = false,
  loginPath = '/login',
  onSaveProfile,
  onChangePassword,
  onToggleNotifications,
  onLogout,
  extraValidate,
  renderExtraFields,
  onResetExtra,
}) {
  const router = useRouter();
  const baseId = useId();

  const [isEditing, setIsEditing] = useState(false);
  const [name, setName] = useState(profile.name || '');
  const [username, setUsername] = useState(profile.username || '');
  const [email, setEmail] = useState(profile.email || '');
  const [contact, setContact] = useState(normalizeTenDigitContact(profile.phone));
  const [address, setAddress] = useState(profile.address || '');
  const [photoUrl, setPhotoUrl] = useState(profile.photoUrl || '');
  const [photoName, setPhotoName] = useState('');
  const [notificationsEnabled, setNotificationsEnabled] = useState(
    profile.notificationsEnabled ?? true
  );
  const [photoError, setPhotoError] = useState(false);
  const [errors, setErrors] = useState({});
  const [feedback, setFeedback] = useState('');

  const [passwordModalOpen, setPasswordModalOpen] = useState(false);
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [passwordError, setPasswordError] = useState('');

  useEffect(() => {
    setPhotoError(false);
  }, [photoUrl]);

  useEffect(() => {
    if (isEditing) return;
    setName(profile.name || '');
    setUsername(profile.username || '');
    setEmail(profile.email || '');
    setContact(normalizeTenDigitContact(profile.phone));
    setAddress(profile.address || '');
    setPhotoUrl(profile.photoUrl || '');
    setNotificationsEnabled(profile.notificationsEnabled ?? true);
  }, [
    isEditing,
    profile.name,
    profile.username,
    profile.email,
    profile.phone,
    profile.address,
    profile.photoUrl,
    profile.notificationsEnabled,
  ]);

  useEffect(() => {
    if (!isEditing) {
      setName(profile.name || '');
      setUsername(profile.username || '');
      setEmail(profile.email || '');
      setContact(normalizeTenDigitContact(profile.phone));
      setAddress(profile.address || '');
      setPhotoUrl(profile.photoUrl || '');
      setNotificationsEnabled(profile.notificationsEnabled ?? true);
    }
  }, [profile, isEditing]);

  const handlePhotoUpload = async (event) => {
    const file = event.target.files?.[0];
    if (!file) return;
    setPhotoName(file.name);
    if (getAccessToken(role)) {
      try {
        const uploaded = await uploadFileApi({ folder: 'avatars', file, role });
        if (uploaded?.publicUrl) {
          setPhotoUrl(uploaded.publicUrl);
          return;
        }
      } catch {
        // Fallback to local preview when upload API is unreachable
      }
    }
    if (typeof FileReader !== 'undefined') {
      const reader = new FileReader();
      reader.onload = () => {
        if (typeof reader.result === 'string') {
          setPhotoUrl(reader.result);
        }
      };
      reader.readAsDataURL(file);
    }
  };

  const handleCancelEdit = () => {
    setIsEditing(false);
    setErrors({});
    setName(profile.name || '');
    setUsername(profile.username || '');
    setEmail(profile.email || '');
    setContact(normalizeTenDigitContact(profile.phone));
    setAddress(profile.address || '');
    setPhotoUrl(profile.photoUrl || '');
    setPhotoName('');
    onResetExtra?.();
  };

  const handleSaveSubmit = (event) => {
    event.preventDefault();
    const nextErrors = {};

    if (!name.trim()) nextErrors.name = 'Name is required';
    if (!username.trim()) nextErrors.username = 'Username is required';
    if (!email.trim() || !email.includes('@')) nextErrors.email = 'Enter a valid email address';
    if (!/^\d{10}$/.test(contact.trim())) {
      nextErrors.contact = 'Enter a valid 10-digit contact number';
    }
    if (!address.trim()) nextErrors.address = 'Address is required';

    const extraErrors = extraValidate ? extraValidate() : {};
    Object.assign(nextErrors, extraErrors);

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return;
    }

    setErrors({});
    onSaveProfile?.({
      name: name.trim(),
      username: username.trim(),
      email: email.trim(),
      phone: contact.trim(),
      address: address.trim(),
      photoUrl,
      notificationsEnabled,
    });
    setIsEditing(false);
    setFeedback('Profile details updated.');
  };

  const handleNotificationsToggle = (event) => {
    const checked = event.target.checked;
    setNotificationsEnabled(checked);
    onToggleNotifications?.(checked);
    setFeedback(`Notifications ${checked ? 'enabled' : 'muted'}.`);
  };

  const handlePasswordSubmit = async (event) => {
    event.preventDefault();
    if (!currentPassword.trim()) {
      setPasswordError('Enter your current password');
      return;
    }
    if (newPassword.trim().length < 6) {
      setPasswordError('New password must be at least 6 characters');
      return;
    }
    if (newPassword !== confirmPassword) {
      setPasswordError('New password and confirmation do not match');
      return;
    }

    if (onChangePassword) {
      try {
        await onChangePassword({ currentPassword, newPassword });
      } catch (err) {
        setPasswordError(err.message || 'Unable to update password.');
        return;
      }
    }

    setPasswordError('');
    setPasswordModalOpen(false);
    setCurrentPassword('');
    setNewPassword('');
    setConfirmPassword('');
    setFeedback('Password updated successfully.');
  };

  const handleLogoutClick = () => {
    onLogout?.();
    router.push(loginPath);
  };

  const handleLoginClick = () => {
    router.push(loginPath);
  };

  return (
    <div className="stack-md">
      {feedback && (
        <Notification variant="success" message={feedback} onDismiss={() => setFeedback('')} />
      )}

      <Card
        title="Profile Information"
        subtitle={
          isEditing
            ? 'Editing enabled — update fields and click Save Profile.'
            : 'Fields are read-only. Click Edit profile to make changes.'
        }
      >
        <form className="stack-md" onSubmit={handleSaveSubmit} noValidate>
          <div className="profile-panel-header">
            <div className="profile-avatar" aria-label="Profile photo preview">
              {photoUrl && !photoError ? (
                <img
                  src={photoUrl}
                  alt={name || 'Profile'}
                  onError={() => setPhotoError(true)}
                />
              ) : (
                <span>{getInitials(name)}</span>
              )}
            </div>

            <div className="profile-upload-field">
              <label className="field-label" htmlFor={`${baseId}-photo`}>
                Photo
              </label>
              <input
                id={`${baseId}-photo`}
                type="file"
                accept="image/*"
                className="profile-upload-input"
                disabled={!isEditing}
                onChange={handlePhotoUpload}
              />
              {photoName && <span className="text-muted">Selected: {photoName}</span>}
            </div>
          </div>

          <div className="grid grid-2">
            <Input
              id={`${baseId}-name`}
              label="Name"
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              disabled={!isEditing}
              error={errors.name}
              required
            />
            <Input
              id={`${baseId}-username`}
              label="Username"
              type="text"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              disabled={!isEditing}
              error={errors.username}
              required
            />
            <Input
              id={`${baseId}-email`}
              label="Email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              disabled={!isEditing}
              error={errors.email}
              required
            />
            <Input
              id={`${baseId}-contact`}
              label="Contact"
              type="number"
              inputMode="numeric"
              value={contact}
              onChange={(e) => {
                const digitsOnly = e.target.value.replace(/\D/g, '').slice(0, 10);
                setContact(digitsOnly);
              }}
              disabled={!isEditing}
              error={errors.contact}
              helperText="10-digit mobile number"
              required
            />
            <Input
              id={`${baseId}-address`}
              label="Address"
              type="text"
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              disabled={!isEditing}
              error={errors.address}
              required
            />

            {renderExtraFields?.({ isEditing, errors })}
          </div>

          <div className="profile-controls-bar">
            <div className="row-wrap">
              {!isEditing ? (
                <Button
                  type="button"
                  onClick={() => {
                    setFeedback('');
                    setIsEditing(true);
                  }}
                >
                  Edit profile
                </Button>
              ) : (
                <>
                  <Button type="submit">Save Profile</Button>
                  <Button type="button" variant="secondary" onClick={handleCancelEdit}>
                    Cancel
                  </Button>
                </>
              )}

              <Button
                type="button"
                variant="outline"
                onClick={() => {
                  setPasswordError('');
                  setPasswordModalOpen(true);
                }}
              >
                Change password
              </Button>
            </div>

            <StatusBadge status={isAuthenticated ? 'active' : 'neutral'}>
              {isAuthenticated ? 'Signed In' : 'Guest Session'}
            </StatusBadge>
          </div>
        </form>
      </Card>

      <Card title="Preferences & Account">
        <div className="stack-md">
          <div className="profile-toggle-row">
            <div>
              <strong>Notifications</strong>
              <p className="text-muted">Receive order, stock, and account status alerts.</p>
            </div>
            <label className="profile-switch" htmlFor={`${baseId}-notifications`}>
              <input
                id={`${baseId}-notifications`}
                type="checkbox"
                role="switch"
                aria-label="Notifications"
                aria-checked={notificationsEnabled}
                className="profile-switch-input"
                checked={notificationsEnabled}
                onChange={handleNotificationsToggle}
              />
              <span className="text-muted">{notificationsEnabled ? 'On' : 'Off'}</span>
            </label>
          </div>

          <div className="profile-account-links">
            <a href="mailto:support@freshcart.in" className="profile-contact-link">
              Contact us
            </a>

            <div className="row-wrap">
              <Button
                type="button"
                variant="outline"
                disabled={isAuthenticated}
                onClick={handleLoginClick}
              >
                Login
              </Button>
              <Button
                type="button"
                variant="danger"
                disabled={!isAuthenticated}
                onClick={handleLogoutClick}
              >
                Log out
              </Button>
            </div>
          </div>
        </div>
      </Card>

      <Modal
        isOpen={passwordModalOpen}
        onClose={() => setPasswordModalOpen(false)}
        title="Change Password"
      >
        <form className="stack-md" onSubmit={handlePasswordSubmit} noValidate>
          <Input
            id={`${baseId}-curr-pass`}
            label="Current Password"
            type="password"
            value={currentPassword}
            onChange={(e) => setCurrentPassword(e.target.value)}
            required
          />
          <Input
            id={`${baseId}-new-pass`}
            label="New Password"
            type="password"
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
            required
          />
          <Input
            id={`${baseId}-confirm-pass`}
            label="Confirm New Password"
            type="password"
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            error={passwordError}
            required
          />
          <div className="row-wrap" style={{ justifyContent: 'flex-end' }}>
            <Button
              type="button"
              variant="secondary"
              onClick={() => setPasswordModalOpen(false)}
            >
              Cancel
            </Button>
            <Button type="submit">Update Password</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

export default ProfilePanel;
