'use client';

import { useState } from 'react';
import Link from 'next/link';
import Card from '../../components/common/Card';
import Input from '../../components/common/Input';
import Dropdown from '../../components/common/Dropdown';
import Button from '../../components/common/Button';
import Notification from '../../components/common/Notification';
import StatusBadge from '../../components/common/StatusBadge';
import { useDelivery } from '../../context/DeliveryContext';
import { useCustomer } from '../../context/CustomerContext';
import { detectCurrentLocation } from '../../utils/geolocation';
import './AuthPages.css';
import './RegisterShopPage.css';

const VEHICLE_OPTIONS = [
  { label: 'EV Scooter', value: 'EV Scooter' },
  { label: 'Motorbike', value: 'Motorbike' },
  { label: 'Petrol Scooter', value: 'Petrol Scooter' },
  { label: 'E-Cycle', value: 'E-Cycle' },
];

function DeliveryRegisterPage() {
  const { customer, isAuthenticated } = useCustomer();
  const delivery = useDelivery();
  const submittedRequest = delivery?.submittedRequest;
  const isRequestApproved = submittedRequest?.status === 'active';

  const [name, setName] = useState('');
  const [mobile, setMobile] = useState('');
  const [email, setEmail] = useState('');
  const [address, setAddress] = useState('');
  const [city, setCity] = useState('');
  const [pincode, setPincode] = useState('');
  const [vehicleType, setVehicleType] = useState('EV Scooter');
  const [vehicleNumber, setVehicleNumber] = useState('');
  const [licenseNumber, setLicenseNumber] = useState('');
  const [photoName, setPhotoName] = useState('');
  const [documentName, setDocumentName] = useState('');
  const [photoFile, setPhotoFile] = useState(null);
  const [documentFile, setDocumentFile] = useState(null);
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');
  const [detectingLoc, setDetectingLoc] = useState(false);
  const [locNotice, setLocNotice] = useState('');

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
          title="Login Required to Register Delivery Partner"
          subtitle="Please sign in to your account before submitting a delivery partner request."
        >
          <div className="stack-md">
            <Notification
              variant="info"
              title="Authentication Required"
              message="Only logged-in users can submit a delivery partner request. Once Admin approves your request, your Delivery Partner username and password will appear in your Notifications section."
            />
            <div className="row-wrap">
              <Link href="/login?redirect=/delivery/register">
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

    if (!name.trim()) nextErrors.name = 'Full name is required';
    if (digits.length !== 10) nextErrors.mobile = 'Enter a valid 10-digit mobile number';
    if (!email.trim() || !email.includes('@')) nextErrors.email = 'Enter a valid email address';
    if (!address.trim()) nextErrors.address = 'Address is required';
    if (!city.trim()) nextErrors.city = 'City is required';
    if (!/^\d{6}$/.test(pincode.trim())) nextErrors.pincode = 'Enter a valid 6-digit pincode';
    if (!vehicleNumber.trim()) nextErrors.vehicleNumber = 'Vehicle number is required';
    if (!licenseNumber.trim()) nextErrors.licenseNumber = 'Driving license number is required';

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return;
    }

    setErrors({});
    setSubmitError('');
    setSubmitting(true);
    try {
      const result = await delivery?.submitDeliveryRequest({
        name,
        phone: digits,
        email,
        submittedByEmail: customer.email,
        address,
        city,
        pincode,
        vehicleType,
        vehicleNumber,
        licenseNumber,
        photoName,
        documentName,
        photoFile,
        documentFile,
      });
      if (result?.ok === false) {
        setSubmitError(result.error || 'Could not submit delivery partner registration.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="auth-wrapper">
      <Card
        className="auth-card-wide"
        title="Delivery Partner Registration"
        subtitle="Submit your contact, vehicle, driving license, and zone details for Admin approval."
      >
        {submittedRequest ? (
          <div className="stack-md">
            <Notification
              variant={isRequestApproved ? 'success' : 'info'}
              title={
                isRequestApproved
                  ? 'Delivery Partner Request Approved!'
                  : 'Delivery Partner Request Submitted'
              }
              message={
                isRequestApproved
                  ? 'Admin has approved your request! Check your Notifications section for your Delivery Partner username and password.'
                  : 'Your request is awaiting Admin approval. Once approved, your Delivery Partner username and password will be sent to your Notifications section.'
              }
            />

            <div className="stack-sm">
              <div className="row-between">
                <span className="text-muted">Partner Name</span>
                <strong>{submittedRequest.name}</strong>
              </div>
              <div className="row-between">
                <span className="text-muted">Mobile</span>
                <span>{submittedRequest.phone}</span>
              </div>
              <div className="row-between">
                <span className="text-muted">Email</span>
                <span>{submittedRequest.email}</span>
              </div>
              <div className="row-between">
                <span className="text-muted">Vehicle</span>
                <span>
                  {submittedRequest.vehicleType} • {submittedRequest.vehicleNumber}
                </span>
              </div>
              <div className="row-between">
                <span className="text-muted">License No.</span>
                <span>{submittedRequest.licenseNumber}</span>
              </div>
              <div className="row-between">
                <span className="text-muted">Zone / Address</span>
                <span>
                  {submittedRequest.address}, {submittedRequest.city}
                </span>
              </div>
              <div className="row-between">
                <span className="text-muted">Status</span>
                <StatusBadge status={submittedRequest.status} />
              </div>
            </div>

            <div className="row-wrap">
              {isRequestApproved && (
                <>
                  <Link href="/notifications">
                    <Button variant="outline">View Credentials in Notifications</Button>
                  </Link>
                  <Link href="/delivery/login">
                    <Button>Sign In to Delivery Panel</Button>
                  </Link>
                </>
              )}
              <Link href="/">
                <Button variant="secondary">Back to Storefront</Button>
              </Link>
            </div>
          </div>
        ) : (
          <form className="stack-md" onSubmit={handleSubmit} noValidate autoComplete="off">
            <div className="row-between">
              <span className="text-muted">Auto-fill zone & address from GPS</span>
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
            <div className="grid grid-2">
              <Input
                id="dp-reg-name"
                label="Full Name"
                placeholder="Amit Pawar"
                value={name}
                onChange={(e) => setName(e.target.value)}
                error={errors.name}
                required
              />

              <div className="field">
                <label className="field-label is-required" htmlFor="dp-reg-mobile">
                  Mobile Number
                </label>
                <div className="phone-input-group">
                  <span className="phone-prefix">+91</span>
                  <input
                    id="dp-reg-mobile"
                    type="tel"
                    inputMode="numeric"
                    maxLength={10}
                    className={`field-input ${errors.mobile ? 'is-error' : ''}`.trim()}
                    placeholder="10-digit mobile number"
                    value={mobile}
                    onChange={(e) => setMobile(e.target.value)}
                    aria-invalid={Boolean(errors.mobile) || undefined}
                  />
                </div>
                {errors.mobile && (
                  <span className="field-error" role="alert">
                    {errors.mobile}
                  </span>
                )}
              </div>

              <Input
                id="dp-reg-email"
                label="Email"
                type="email"
                placeholder="rider@freshcart.in"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                error={errors.email}
                required
              />

              <Input
                id="dp-reg-address"
                label="Residential Address"
                placeholder="Sector 5, Baner Road"
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                error={errors.address}
                required
              />

              <Input
                id="dp-reg-city"
                label="City"
                placeholder="Pune"
                value={city}
                onChange={(e) => setCity(e.target.value)}
                error={errors.city}
                required
              />

              <Input
                id="dp-reg-pincode"
                label="Pincode"
                maxLength={6}
                placeholder="411001"
                value={pincode}
                onChange={(e) => setPincode(e.target.value)}
                error={errors.pincode}
                required
              />

              <Dropdown
                id="dp-reg-vehicle-type"
                label="Vehicle Type"
                options={VEHICLE_OPTIONS}
                value={vehicleType}
                onChange={(e) => setVehicleType(e.target.value)}
              />

              <Input
                id="dp-reg-vehicle-no"
                label="Vehicle Number"
                placeholder="MH-12-CD-2281"
                value={vehicleNumber}
                onChange={(e) => setVehicleNumber(e.target.value)}
                error={errors.vehicleNumber}
                required
              />

              <Input
                id="dp-reg-license"
                label="Driving License Number"
                placeholder="MH12-20220012345"
                value={licenseNumber}
                onChange={(e) => setLicenseNumber(e.target.value)}
                error={errors.licenseNumber}
                required
              />

              <div className="field">
                <label className="field-label" htmlFor="dp-reg-photo">
                  Partner Photo
                </label>
                <input
                  id="dp-reg-photo"
                  type="file"
                  accept="image/*"
                  className="field-input"
                  onChange={(e) => {
                    const file = e.target.files?.[0] || null;
                    setPhotoFile(file);
                    setPhotoName(file?.name || '');
                  }}
                />
                {photoName && <span className="field-helper">Selected: {photoName}</span>}
              </div>

              <div className="field">
                <label className="field-label" htmlFor="dp-reg-doc">
                  Driving License / KYC Document
                </label>
                <input
                  id="dp-reg-doc"
                  type="file"
                  accept=".pdf,image/*"
                  className="field-input"
                  onChange={(e) => {
                    const file = e.target.files?.[0] || null;
                    setDocumentFile(file);
                    setDocumentName(file?.name || '');
                  }}
                />
                {documentName && <span className="field-helper">Selected: {documentName}</span>}
              </div>
            </div>

            {submitError && (
              <Notification variant="danger" title="Submission Failed" message={submitError} />
            )}

            <Button type="submit" fullWidth disabled={submitting}>
              {submitting ? 'Submitting...' : 'Submit Details'}
            </Button>
          </form>
        )}

        <div className="auth-role-links">
          <span className="text-muted">
            Already approved? <Link href="/delivery/login">Sign In to Delivery Panel</Link>
          </span>
          <Link href="/" className="text-muted">
            Back to Customer Storefront
          </Link>
        </div>
      </Card>
    </div>
  );
}

export default DeliveryRegisterPage;
