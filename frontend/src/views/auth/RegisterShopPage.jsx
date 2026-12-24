'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { getAccessToken } from '../../apiService/apiClient';
import { mergeSelectedFiles } from '../../apiService/uploadApi';
import Card from '../../components/common/Card';
import Input from '../../components/common/Input';
import Button from '../../components/common/Button';
import Notification from '../../components/common/Notification';
import StatusBadge from '../../components/common/StatusBadge';
import { useShopAccess } from '../../context/ShopAccessContext';
import { useCustomer } from '../../context/CustomerContext';
import { detectCurrentLocation } from '../../utils/geolocation';
import './AuthPages.css';
import './RegisterShopPage.css';

function RegisterShopPage() {
  const { customer, isAuthenticated } = useCustomer();
  const { submittedRequest, submitShopRequest, fetchMyShopApplication } = useShopAccess();
  const isRequestApproved = submittedRequest?.status === 'active';

  const [name, setName] = useState('');
  const [shopName, setShopName] = useState('');
  const [mobile, setMobile] = useState('');
  const [email, setEmail] = useState('');
  const [gstNumber, setGstNumber] = useState('');
  const [licenseNumber, setLicenseNumber] = useState('');
  const [address, setAddress] = useState('');
  const [city, setCity] = useState('');
  const [pincode, setPincode] = useState('');
  const [photoFiles, setPhotoFiles] = useState([]);
  const [documentFiles, setDocumentFiles] = useState([]);
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');
  const [detectingLoc, setDetectingLoc] = useState(false);
  const [locNotice, setLocNotice] = useState('');

  useEffect(() => {
    if (isAuthenticated && getAccessToken('customer')) {
      fetchMyShopApplication();
    }
  }, [isAuthenticated, fetchMyShopApplication]);

  const handleDetectLocation = async () => {
    setLocNotice('');
    setDetectingLoc(true);
    try {
      const detected = await detectCurrentLocation();
      if (detected.city) setCity(detected.city);
      if (detected.pincode) setPincode(detected.pincode);
      if (detected.suburb) setAddress(detected.suburb);
      const areaLabel = [detected.city, detected.state, detected.country]
        .filter(Boolean)
        .join(', ');
      setLocNotice(
        `Detected ${detected.pincode || 'location'}${areaLabel ? ` (${areaLabel})` : ''}.`
      );
    } catch (err) {
      setErrors((prev) => ({ ...prev, location: err.message }));
    } finally {
      setDetectingLoc(false);
    }
  };

  if (!isAuthenticated) {
    return (
      <div className="auth-wrapper">
        <Card
          className="auth-card"
          title="Login Required to Register Shop"
          subtitle="Please sign in to your account before submitting a shop registration request."
        >
          <div className="stack-md">
            <Notification
              variant="info"
              title="Authentication Required"
              message="Only logged-in users can submit a shop registration request. Once Admin approves your request, your Shopkeeper username and password will appear in your Notifications section."
            />
            <div className="row-wrap">
              <Link href="/login?redirect=/register-shop">
                <Button>Sign In</Button>
              </Link>
              <Link href="/register">
                <Button variant="outline">Create Account</Button>
              </Link>
            </div>
          </div>
        </Card>
      </div>
    );
  }

  const handleSubmit = async (event) => {
    event.preventDefault();
    const nextErrors = {};
    const digits = mobile.replace(/\D/g, '');

    if (!name.trim()) nextErrors.name = 'Your name is required';
    if (!shopName.trim()) nextErrors.shopName = 'Shop name is required';
    if (digits.length !== 10) nextErrors.mobile = 'Enter a valid 10-digit mobile number';
    if (!email.trim() || !email.includes('@')) nextErrors.email = 'Enter a valid email address';
    if (!/^[0-9A-Za-z]{15}$/.test(gstNumber.trim())) {
      nextErrors.gstNumber = 'Enter a valid 15-character GST number';
    }
    if (!address.trim()) nextErrors.address = 'Shop address is required';
    if (!city.trim()) nextErrors.city = 'City is required';
    if (!/^\d{6}$/.test(pincode.trim())) nextErrors.pincode = 'Enter a valid 6-digit pincode';

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return;
    }

    setErrors({});
    setSubmitError('');
    setSubmitting(true);
    const res = await submitShopRequest({
      name,
      shopName,
      phone: digits,
      email,
      submittedByEmail: customer.email,
      gstNumber,
      licenseNumber,
      address,
      city,
      pincode,
      photoName: photoFiles.map((f) => f.name).join(', '),
      documentName: documentFiles.map((f) => f.name).join(', '),
      photoFile: photoFiles[0] || null,
      photoFiles,
      documentFile: documentFiles[0] || null,
      documentFiles,
    });
    setSubmitting(false);
    if (res?.ok === false) {
      setSubmitError(res.error || 'Could not submit shop registration.');
    }
  };

  return (
    <div className="auth-wrapper">
      <Card
        className="auth-card-wide"
        title="Register Your Shop"
        subtitle="Provide your owner, store, GST, address, and document details for Admin approval."
      >
        {submittedRequest ? (
          <div className="stack-md">
            <Notification
              variant={isRequestApproved ? 'success' : 'info'}
              title={
                isRequestApproved
                  ? 'Shop Request Approved!'
                  : 'Shop Registration Request Submitted'
              }
              message={
                isRequestApproved
                  ? 'Admin has approved your request! Check your Notifications section for your Shopkeeper username and password.'
                  : 'Your request is awaiting Admin approval. Once approved, your Shopkeeper username and password will be sent to your Notifications section.'
              }
            />

            <div className="stack-sm">
              <div className="row-between">
                <span className="text-muted">Shop Name</span>
                <strong>{submittedRequest.name}</strong>
              </div>
              <div className="row-between">
                <span className="text-muted">Owner Name</span>
                <span>{submittedRequest.owner}</span>
              </div>
              <div className="row-between">
                <span className="text-muted">Mobile</span>
                <span>{submittedRequest.phone}</span>
              </div>
              <div className="row-between">
                <span className="text-muted">Email</span>
                <span>{submittedRequest.email}</span>
              </div>
              {submittedRequest.gstNumber && (
                <div className="row-between">
                  <span className="text-muted">GST Number</span>
                  <span>{submittedRequest.gstNumber}</span>
                </div>
              )}
              <div className="row-between">
                <span className="text-muted">Address</span>
                <span>
                  {submittedRequest.address ? `${submittedRequest.address}, ` : ''}
                  {submittedRequest.city}
                </span>
              </div>
              <div className="row-between">
                <span className="text-muted">Status</span>
                <StatusBadge status={submittedRequest.status} />
              </div>
            </div>

            {isRequestApproved && (
              <div className="row-wrap">
                <Link href="/notifications">
                  <Button variant="outline">View Credentials in Notifications</Button>
                </Link>
                <Link href="/shopkeeper/login">
                  <Button>Sign In to Shopkeeper Portal</Button>
                </Link>
              </div>
            )}
          </div>
        ) : (
          <form className="grid grid-2" onSubmit={handleSubmit} noValidate>
            {submitError && (
              <div style={{ gridColumn: '1 / -1' }}>
                <Notification variant="danger" message={submitError} onDismiss={() => setSubmitError('')} />
              </div>
            )}
            <Input
              id="shop-req-name"
              label="Your Name"
              placeholder="Ramesh Patel"
              value={name}
              onChange={(e) => setName(e.target.value)}
              error={errors.name}
              required
            />

            <Input
              id="shop-req-shop-name"
              label="Shop Name"
              placeholder="Green Valley Mart"
              value={shopName}
              onChange={(e) => setShopName(e.target.value)}
              error={errors.shopName}
              required
            />

            <div className="field">
              <label className="field-label is-required" htmlFor="shop-req-mobile">
                Mobile Number
              </label>
              <div className="phone-input-group">
                <span className="phone-prefix">+91</span>
                <input
                  id="shop-req-mobile"
                  type="tel"
                  maxLength={10}
                  className={`field-input ${errors.mobile ? 'is-error' : ''}`.trim()}
                  placeholder="9876543210"
                  value={mobile}
                  onChange={(e) => setMobile(e.target.value)}
                  aria-invalid={Boolean(errors.mobile) || undefined}
                  required
                />
              </div>
              {errors.mobile && (
                <span className="field-error" role="alert">
                  {errors.mobile}
                </span>
              )}
            </div>

            <Input
              id="shop-req-email"
              label="Email"
              type="email"
              placeholder="shop@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              error={errors.email}
              required
            />

            <Input
              id="shop-req-gst"
              label="GST Number"
              placeholder="27ABCDE1234F1Z5"
              maxLength={15}
              value={gstNumber}
              onChange={(e) => setGstNumber(e.target.value)}
              error={errors.gstNumber}
              required
            />

            <Input
              id="shop-req-license"
              label="FSSAI / Trade License Number"
              placeholder="11524001000123 (Optional)"
              value={licenseNumber}
              onChange={(e) => setLicenseNumber(e.target.value)}
            />

            <div className="row-between">
              <span className="text-muted">Auto-fill shop address from GPS</span>
              <Button
                type="button"
                size="sm"
                variant="outline"
                disabled={detectingLoc}
                onClick={handleDetectLocation}
              >
                {detectingLoc ? 'Detecting...' : 'Use Current Location'}
              </Button>
            </div>
            {locNotice && (
              <Notification variant="info" message={locNotice} onDismiss={() => setLocNotice('')} />
            )}
            {errors.location && <Notification variant="warning" message={errors.location} />}

            <Input
              id="shop-req-address"
              label="Shop Address"
              placeholder="Shop 12, Baner High Street"
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              error={errors.address}
              required
            />

            <div className="grid grid-2">
              <Input
                id="shop-req-city"
                label="City"
                placeholder="Pune"
                value={city}
                onChange={(e) => setCity(e.target.value)}
                error={errors.city}
                required
              />
              <Input
                id="shop-req-pincode"
                label="Pincode"
                maxLength={6}
                placeholder="411001"
                value={pincode}
                onChange={(e) => setPincode(e.target.value)}
                error={errors.pincode}
                required
              />
            </div>

            <div className="stack-sm">
              <Input
                id="shop-req-photo"
                label="Shop Photo"
                type="file"
                accept="image/*"
                multiple
                helperText={
                  photoFiles.length > 0
                    ? `Selected (${photoFiles.length}): ${photoFiles.map((f) => f.name).join(', ')}`
                    : 'Upload one or more storefront photos'
                }
                onChange={(e) => {
                  const next = mergeSelectedFiles(photoFiles, e.target.files);
                  setPhotoFiles(next);
                  e.target.value = '';
                }}
              />
              {photoFiles.length > 0 && (
                <div className="row-wrap">
                  {photoFiles.map((file, idx) => (
                    <Button
                      key={`${file.name}-${idx}`}
                      type="button"
                      size="sm"
                      variant="secondary"
                      onClick={() =>
                        setPhotoFiles((prev) => prev.filter((_, itemIdx) => itemIdx !== idx))
                      }
                    >
                      {file.name} ×
                    </Button>
                  ))}
                </div>
              )}
            </div>

            <div className="stack-sm">
              <Input
                id="shop-req-document"
                label="Required Documents (GST / KYC)"
                type="file"
                accept=".pdf,image/*"
                multiple
                helperText={
                  documentFiles.length > 0
                    ? `Selected (${documentFiles.length}): ${documentFiles.map((f) => f.name).join(', ')}`
                    : 'Upload one or more PDFs or images'
                }
                onChange={(e) => {
                  const next = mergeSelectedFiles(documentFiles, e.target.files);
                  setDocumentFiles(next);
                  e.target.value = '';
                }}
              />
              {documentFiles.length > 0 && (
                <div className="row-wrap">
                  {documentFiles.map((file, idx) => (
                    <Button
                      key={`${file.name}-${idx}`}
                      type="button"
                      size="sm"
                      variant="secondary"
                      onClick={() =>
                        setDocumentFiles((prev) => prev.filter((_, itemIdx) => itemIdx !== idx))
                      }
                    >
                      {file.name} ×
                    </Button>
                  ))}
                </div>
              )}
            </div>

            <div style={{ gridColumn: '1 / -1' }}>
              <Button type="submit" fullWidth loading={submitting}>
                Submit Details
              </Button>
            </div>
          </form>
        )}

        <div className="shop-mail-box">
          Or mail at{' '}
          <a href="mailto:bd@freshkartin" className="shop-mail-link">
            bd@freshkartin
          </a>
        </div>
      </Card>
    </div>
  );
}

export default RegisterShopPage;
