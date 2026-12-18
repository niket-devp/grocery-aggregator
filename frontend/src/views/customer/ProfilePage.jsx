'use client';

import { useEffect, useState } from 'react';
import PageHeader from '../../components/common/PageHeader';
import Card from '../../components/common/Card';
import StatCard from '../../components/common/StatCard';
import Input from '../../components/common/Input';
import Button from '../../components/common/Button';
import Modal from '../../components/common/Modal';
import ConfirmDialog from '../../components/common/ConfirmDialog';
import EmptyState from '../../components/common/EmptyState';
import Notification from '../../components/common/Notification';
import StatusBadge from '../../components/common/StatusBadge';
import ProfilePanel from '../../components/domain/ProfilePanel';
import { useCustomer } from '../../context/CustomerContext';
import { detectCurrentLocation } from '../../utils/geolocation';

function validateAddressFields({ label, fullName, phone, street, city, state, pincode }) {
  const digits = String(phone || '').replace(/\D/g, '');
  if (!label.trim()) return 'Enter an address label (e.g. Home, Office).';
  if (!fullName.trim()) return 'Recipient name is required.';
  if (digits.length !== 10) return 'Enter a valid 10-digit contact number.';
  if (!street.trim() || street.trim().length < 5) {
    return 'Enter complete house / street address.';
  }
  if (!city.trim()) return 'City is required.';
  if (!state.trim()) return 'State is required.';
  if (!/^\d{6}$/.test(String(pincode || '').trim())) {
    return 'Enter a valid 6-digit pincode.';
  }
  return '';
}

function ProfilePage() {
  const {
    customer,
    isAuthenticated,
    logoutCustomer,
    orders,
    ratings,
    updateProfile,
    changePasswordWithBackend,
    addAddress,
    updateAddress,
    removeAddress,
    setDefaultAddress,
  } = useCustomer();

  const [defaultPincode, setDefaultPincode] = useState(customer.defaultPincode || '');

  const [addrLabel, setAddrLabel] = useState('');
  const [addrFullName, setAddrFullName] = useState(customer.name || '');
  const [addrPhone, setAddrPhone] = useState(
    String(customer.phone || '').replace(/\D/g, '').slice(-10)
  );
  const [addrStreet, setAddrStreet] = useState('');
  const [addrLandmark, setAddrLandmark] = useState('');
  const [addrCity, setAddrCity] = useState('');
  const [addrState, setAddrState] = useState('');
  const [addrPincode, setAddrPincode] = useState('');
  const [addrIsDefault, setAddrIsDefault] = useState(false);
  const [addrError, setAddrError] = useState('');
  const [addrFeedback, setAddrFeedback] = useState('');
  const [detectingLoc, setDetectingLoc] = useState(false);

  const [editingAddress, setEditingAddress] = useState(null);
  const [editLabel, setEditLabel] = useState('');
  const [editFullName, setEditFullName] = useState('');
  const [editPhone, setEditPhone] = useState('');
  const [editStreet, setEditStreet] = useState('');
  const [editLandmark, setEditLandmark] = useState('');
  const [editCity, setEditCity] = useState('');
  const [editState, setEditState] = useState('');
  const [editPincode, setEditPincode] = useState('');
  const [editIsDefault, setEditIsDefault] = useState(false);
  const [editError, setEditError] = useState('');

  const [deleteTarget, setDeleteTarget] = useState(null);

  useEffect(() => {
    if (customer.defaultPincode) {
      setDefaultPincode((prev) => prev || customer.defaultPincode);
    }
    if (customer.name) {
      setAddrFullName((prev) => prev || customer.name);
    }
    if (customer.phone) {
      const normalized = String(customer.phone).replace(/\D/g, '').slice(-10);
      if (normalized) setAddrPhone((prev) => prev || normalized);
    }
  }, [customer.defaultPincode, customer.name, customer.phone]);

  const handleUseLocationForNew = async () => {
    setAddrError('');
    setDetectingLoc(true);
    try {
      const detected = await detectCurrentLocation();
      if (detected.city) setAddrCity(detected.city);
      if (detected.state) setAddrState(detected.state);
      if (detected.pincode) setAddrPincode(detected.pincode);
      if (!addrStreet.trim() && detected.suburb) setAddrStreet(detected.suburb);
    } catch (err) {
      setAddrError(err.message || 'Unable to detect location.');
    } finally {
      setDetectingLoc(false);
    }
  };

  const handleAddAddress = async (event) => {
    event.preventDefault();
    const validationError = validateAddressFields({
      label: addrLabel,
      fullName: addrFullName,
      phone: addrPhone,
      street: addrStreet,
      city: addrCity,
      state: addrState,
      pincode: addrPincode,
    });
    if (validationError) {
      setAddrError(validationError);
      return;
    }

    setAddrError('');
    const result = await addAddress({
      label: addrLabel.trim(),
      fullName: addrFullName.trim(),
      phone: addrPhone.replace(/\D/g, '').slice(-10),
      street: addrStreet.trim(),
      landmark: addrLandmark.trim(),
      city: addrCity.trim(),
      state: addrState.trim(),
      pincode: addrPincode.trim(),
      isDefault: addrIsDefault,
    });
    if (result?.ok === false) {
      setAddrError(result.error || 'Could not save address.');
      return;
    }
    setAddrFeedback(`Added "${addrLabel.trim()}" address.`);
    setAddrLabel('');
    setAddrStreet('');
    setAddrLandmark('');
    setAddrCity('');
    setAddrState('');
    setAddrPincode('');
    setAddrIsDefault(false);
  };

  const openEditModal = (addr) => {
    setEditingAddress(addr);
    setEditLabel(addr.label || '');
    setEditFullName(addr.fullName || customer.name || '');
    setEditPhone(String(addr.phone || customer.phone || '').replace(/\D/g, '').slice(-10));
    setEditStreet(addr.street || '');
    setEditLandmark(addr.landmark || '');
    setEditCity(addr.city || '');
    setEditState(addr.state || '');
    setEditPincode(addr.pincode || '');
    setEditIsDefault(Boolean(addr.isDefault));
    setEditError('');
  };

  const handleEditAddressSave = async (event) => {
    event.preventDefault();
    if (!editingAddress) return;

    const validationError = validateAddressFields({
      label: editLabel,
      fullName: editFullName,
      phone: editPhone,
      street: editStreet,
      city: editCity,
      state: editState,
      pincode: editPincode,
    });
    if (validationError) {
      setEditError(validationError);
      return;
    }

    const result = await updateAddress(editingAddress.id, {
      label: editLabel.trim(),
      fullName: editFullName.trim(),
      phone: editPhone.replace(/\D/g, '').slice(-10),
      street: editStreet.trim(),
      landmark: editLandmark.trim(),
      city: editCity.trim(),
      state: editState.trim(),
      pincode: editPincode.trim(),
      isDefault: editIsDefault,
    });
    if (result?.ok === false) {
      setEditError(result.error || 'Could not update address.');
      return;
    }
    setAddrFeedback(`Updated "${editLabel.trim()}" address.`);
    setEditingAddress(null);
  };

  return (
    <div className="stack-lg">
      <PageHeader
        title="Customer Profile"
        subtitle="Manage your personal details, security, notifications, and saved delivery addresses."
      />

      <div className="grid grid-3">
        <StatCard label="Orders Placed" value={`${orders.length}`} hint="Across partner shops" />
        <StatCard
          label="Saved Addresses"
          value={`${customer.addresses.length}`}
          hint="Ready for checkout"
        />
        <StatCard
          label="Product Ratings"
          value={`${ratings.length}`}
          hint="Verified purchases"
        />
      </div>

      <ProfilePanel
        profile={customer}
        role="customer"
        isAuthenticated={isAuthenticated}
        loginPath="/login"
        onSaveProfile={(payload) =>
          updateProfile({
            ...payload,
            defaultPincode: defaultPincode.trim(),
          })
        }
        onChangePassword={changePasswordWithBackend}
        onToggleNotifications={(checked) =>
          updateProfile({ notificationsEnabled: checked })
        }
        onLogout={logoutCustomer}
        onResetExtra={() => setDefaultPincode(customer.defaultPincode || '')}
        renderExtraFields={({ isEditing }) => (
          <Input
            id="prof-pincode"
            label="Default Pincode"
            maxLength={6}
            value={defaultPincode}
            onChange={(e) => setDefaultPincode(e.target.value)}
            disabled={!isEditing}
          />
        )}
      />

      <Card
        title="Saved Addresses"
        subtitle="Add, edit, set default, or remove delivery addresses for faster checkout."
      >
        <div className="stack-md">
          {addrFeedback && (
            <Notification
              variant="success"
              message={addrFeedback}
              onDismiss={() => setAddrFeedback('')}
            />
          )}

          {customer.addresses.length > 0 ? (
            <div className="stack-md">
              {customer.addresses.map((addr) => (
                <div
                  key={addr.id}
                  className={`saved-address-card ${addr.isDefault ? 'is-default' : ''}`.trim()}
                >
                  <div className="row-between">
                    <div className="row-wrap">
                      <strong>{addr.label}</strong>
                      {addr.isDefault && <StatusBadge status="active">Default</StatusBadge>}
                      <StatusBadge variant="info">{addr.pincode}</StatusBadge>
                    </div>

                    <div className="row-wrap">
                      {!addr.isDefault && (
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => {
                            setDefaultAddress(addr.id);
                            setAddrFeedback(`"${addr.label}" set as default delivery address.`);
                          }}
                        >
                          Set Default
                        </Button>
                      )}
                      <Button
                        size="sm"
                        variant="secondary"
                        onClick={() => openEditModal(addr)}
                      >
                        Edit
                      </Button>
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => setDeleteTarget(addr)}
                      >
                        Remove
                      </Button>
                    </div>
                  </div>

                  <div className="stack-sm" style={{ marginTop: '0.35rem' }}>
                    <span>
                      {addr.fullName || customer.name} • {addr.phone || customer.phone}
                    </span>
                    <p className="text-muted">
                      {addr.street}
                      {addr.landmark ? `, ${addr.landmark}` : ''}, {addr.city}
                      {addr.state ? `, ${addr.state}` : ''} — {addr.pincode}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <EmptyState
              icon="📍"
              title="No saved addresses yet"
              description="Add a delivery address below to prefill checkout automatically."
            />
          )}

          <form className="stack-sm" onSubmit={handleAddAddress} noValidate>
            <div className="row-between">
              <strong>Add New Address</strong>
              <Button
                type="button"
                size="sm"
                variant="outline"
                disabled={detectingLoc}
                onClick={handleUseLocationForNew}
              >
                {detectingLoc ? 'Detecting...' : 'Use Current Location'}
              </Button>
            </div>

            <div className="grid grid-3">
              <Input
                id="new-addr-label"
                label="Address Label (Home / Office)"
                placeholder="Home"
                value={addrLabel}
                onChange={(e) => setAddrLabel(e.target.value)}
                required
              />
              <Input
                id="new-addr-recipient"
                label="Recipient Name"
                placeholder="Aarav Sharma"
                value={addrFullName}
                onChange={(e) => setAddrFullName(e.target.value)}
                required
              />
              <Input
                id="new-addr-phone"
                label="Contact Number"
                type="tel"
                maxLength={10}
                placeholder="9876543210"
                value={addrPhone}
                onChange={(e) =>
                  setAddrPhone(e.target.value.replace(/\D/g, '').slice(0, 10))
                }
                required
              />
            </div>

            <div className="grid grid-2">
              <Input
                id="new-addr-street"
                label="House / Street Address"
                placeholder="Flat 402, Baner Road"
                value={addrStreet}
                onChange={(e) => setAddrStreet(e.target.value)}
                required
              />
              <Input
                id="new-addr-landmark"
                label="Landmark (Optional)"
                placeholder="Near Metro Station"
                value={addrLandmark}
                onChange={(e) => setAddrLandmark(e.target.value)}
              />
            </div>

            <div className="grid grid-3">
              <Input
                id="new-addr-city"
                label="City"
                placeholder="Pune"
                value={addrCity}
                onChange={(e) => setAddrCity(e.target.value)}
                required
              />
              <Input
                id="new-addr-state"
                label="State"
                placeholder="Maharashtra"
                value={addrState}
                onChange={(e) => setAddrState(e.target.value)}
                required
              />
              <Input
                id="new-addr-pincode"
                label="Pincode"
                maxLength={6}
                placeholder="411001"
                value={addrPincode}
                onChange={(e) =>
                  setAddrPincode(e.target.value.replace(/\D/g, '').slice(0, 6))
                }
                required
              />
            </div>

            <label className="row-wrap" style={{ cursor: 'pointer' }}>
              <input
                type="checkbox"
                checked={addrIsDefault}
                onChange={(e) => setAddrIsDefault(e.target.checked)}
              />
              <span>Set as default delivery address</span>
            </label>

            {addrError && <Notification variant="warning" message={addrError} />}

            <div>
              <Button type="submit" variant="outline">
                Add Address
              </Button>
            </div>
          </form>
        </div>
      </Card>

      <Modal
        isOpen={Boolean(editingAddress)}
        onClose={() => setEditingAddress(null)}
        title={editingAddress ? `Edit Address — ${editingAddress.label}` : 'Edit Address'}
      >
        <form className="stack-md" onSubmit={handleEditAddressSave} noValidate>
          <Input
            id="edit-addr-label"
            label="Address Label"
            value={editLabel}
            onChange={(e) => setEditLabel(e.target.value)}
            required
          />
          <div className="grid grid-2">
            <Input
              id="edit-addr-recipient"
              label="Recipient Name"
              value={editFullName}
              onChange={(e) => setEditFullName(e.target.value)}
              required
            />
            <Input
              id="edit-addr-phone"
              label="Contact Number"
              type="tel"
              maxLength={10}
              value={editPhone}
              onChange={(e) =>
                setEditPhone(e.target.value.replace(/\D/g, '').slice(0, 10))
              }
              required
            />
          </div>
          <Input
            id="edit-addr-street"
            label="House / Street Address"
            value={editStreet}
            onChange={(e) => setEditStreet(e.target.value)}
            required
          />
          <Input
            id="edit-addr-landmark"
            label="Landmark (Optional)"
            value={editLandmark}
            onChange={(e) => setEditLandmark(e.target.value)}
          />
          <div className="grid grid-3">
            <Input
              id="edit-addr-city"
              label="City"
              value={editCity}
              onChange={(e) => setEditCity(e.target.value)}
              required
            />
            <Input
              id="edit-addr-state"
              label="State"
              value={editState}
              onChange={(e) => setEditState(e.target.value)}
              required
            />
            <Input
              id="edit-addr-pincode"
              label="Pincode"
              maxLength={6}
              value={editPincode}
              onChange={(e) =>
                setEditPincode(e.target.value.replace(/\D/g, '').slice(0, 6))
              }
              required
            />
          </div>

          <label className="row-wrap" style={{ cursor: 'pointer' }}>
            <input
              type="checkbox"
              checked={editIsDefault}
              onChange={(e) => setEditIsDefault(e.target.checked)}
            />
            <span>Set as default delivery address</span>
          </label>

          {editError && <Notification variant="warning" message={editError} />}

          <div className="row-wrap" style={{ justifyContent: 'flex-end' }}>
            <Button
              type="button"
              variant="secondary"
              onClick={() => setEditingAddress(null)}
            >
              Cancel
            </Button>
            <Button type="submit">Save Address</Button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        isOpen={Boolean(deleteTarget)}
        title="Remove Address"
        message={
          deleteTarget
            ? `Are you sure you want to remove "${deleteTarget.label}" (${deleteTarget.street})?`
            : ''
        }
        confirmLabel="Remove"
        onCancel={() => setDeleteTarget(null)}
        onConfirm={async () => {
          const result = await removeAddress(deleteTarget.id);
          if (result?.ok === false) {
            setAddrError(result.error || 'Could not remove address.');
          } else {
            setAddrFeedback(`Removed "${deleteTarget.label}" address.`);
          }
          setDeleteTarget(null);
        }}
      />
    </div>
  );
}

export default ProfilePage;
