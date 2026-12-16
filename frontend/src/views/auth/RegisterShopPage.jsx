'use client';

import { useState } from 'react';
import Link from 'next/link';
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
  const { submittedRequest, submitShopRequest } = useShopAccess();
  const isRequestApproved = submittedRequest?.status === 'active';

  const [name, setName] = useState('Kiran Owner');
  const [shopName, setShopName] = useState('Kiran Fresh Mart');
  const [mobile, setMobile] = useState('9876500001');
  const [email, setEmail] = useState('kiran@mart.in');
  const [gstNumber, setGstNumber] = useState('27ABCDE1234F1Z5');
  const [licenseNumber, setLicenseNumber] = useState('11524001000123');
  const [address, setAddress] = useState('Shop 12, Baner Road');
  const [city, setCity] = useState('Pune');
  const [pincode, setPincode] = useState('411001');
  const [photoName, setPhotoName] = useState('');
  const [documentName, setDocumentName] = useState('');
  const [errors, setErrors] = useState({});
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

  const handleSubmit = (event) => {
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
    submitShopRequest({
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
      photoName,
      documentName,
    });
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

            <Input
              id="shop-req-photo"
              label="Shop Photo"
              type="file"
              accept="image/*"
              helperText={photoName ? `Selected: ${photoName}` : 'Upload storefront photo'}
              onChange={(e) => setPhotoName(e.target.files?.[0]?.name || '')}
            />

            <Input
              id="shop-req-document"
              label="Required Documents (GST / KYC)"
              type="file"
              accept=".pdf,image/*"
              helperText={documentName ? `Selected: ${documentName}` : 'Upload PDF or image'}
              onChange={(e) => setDocumentName(e.target.files?.[0]?.name || '')}
            />

            <div style={{ gridColumn: '1 / -1' }}>
              <Button type="submit" fullWidth>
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
