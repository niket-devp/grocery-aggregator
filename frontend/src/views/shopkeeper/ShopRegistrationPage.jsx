'use client';

import { useState } from 'react';
import PageHeader from '../../components/common/PageHeader';
import Card from '../../components/common/Card';
import Input from '../../components/common/Input';
import Button from '../../components/common/Button';
import Notification from '../../components/common/Notification';
import StatusBadge from '../../components/common/StatusBadge';
import { useShopkeeper } from '../../context/ShopkeeperContext';

function ShopRegistrationPage() {
  const { shopProfile, registerShopDetails } = useShopkeeper();

  const [shopName, setShopName] = useState(shopProfile.shopName || '');
  const [gstNumber, setGstNumber] = useState(shopProfile.gstNumber || '');
  const [address, setAddress] = useState(shopProfile.address || '');
  const [city, setCity] = useState(shopProfile.city || '');
  const [pincode, setPincode] = useState(shopProfile.pincode || '');
  const [photoName, setPhotoName] = useState(shopProfile.photoName || '');
  const [documentName, setDocumentName] = useState(shopProfile.documentName || '');
  const [errors, setErrors] = useState({});
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = (event) => {
    event.preventDefault();
    const nextErrors = {};
    if (!shopName.trim()) nextErrors.shopName = 'Shop name is required';
    if (!/^[0-9A-Za-z]{15}$/.test(gstNumber.trim())) {
      nextErrors.gstNumber = 'Enter a valid 15-character GST number';
    }
    if (!address.trim()) nextErrors.address = 'Shop address is required';
    if (!/^\d{6}$/.test(pincode.trim())) nextErrors.pincode = 'Enter a valid 6-digit pincode';

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return;
    }

    setErrors({});
    registerShopDetails({
      shopName: shopName.trim(),
      gstNumber: gstNumber.trim().toUpperCase(),
      address: address.trim(),
      city: city.trim(),
      pincode: pincode.trim(),
      photoName: photoName || 'storefront.jpg',
      documentName: documentName || 'business-doc.pdf',
    });
    setSubmitted(true);
  };

  return (
    <div className="stack-lg">
      <PageHeader
        title="Shop Registration & Documents"
        subtitle="Register your shop with GST number, address, store photo, and required KYC documents."
        actions={<StatusBadge status={shopProfile.verificationStatus} />}
      />

      {submitted && (
        <Notification
          variant="success"
          title="Shop Registration Submitted"
          message="Your shop details, photo, and documents have been submitted for Admin review."
          onDismiss={() => setSubmitted(false)}
        />
      )}

      <Card title="Store Details & KYC">
        <form className="grid grid-2" onSubmit={handleSubmit} noValidate>
          <Input
            id="shop-name"
            label="Shop Name"
            placeholder="Green Valley Mart"
            value={shopName}
            onChange={(e) => setShopName(e.target.value)}
            error={errors.shopName}
            required
          />
          <Input
            id="shop-license"
            label="GST Number"
            placeholder="27ABCDE1234F1Z5"
            maxLength={15}
            value={gstNumber}
            onChange={(e) => setGstNumber(e.target.value)}
            error={errors.gstNumber}
            required
          />
          <Input
            id="shop-address"
            label="Shop Address"
            placeholder="Shop 12, Baner High Street"
            value={address}
            onChange={(e) => setAddress(e.target.value)}
            error={errors.address}
            required
          />
          <div className="grid grid-2">
            <Input
              id="shop-city"
              label="City"
              placeholder="Pune"
              value={city}
              onChange={(e) => setCity(e.target.value)}
            />
            <Input
              id="shop-pincode"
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
            id="shop-photo"
            label="Shop Photo"
            type="file"
            accept="image/*"
            helperText={photoName ? `Selected: ${photoName}` : 'Upload storefront photo'}
            onChange={(e) => setPhotoName(e.target.files?.[0]?.name || '')}
          />
          <Input
            id="shop-doc"
            label="Business Document (PDF/Image)"
            type="file"
            accept=".pdf,image/*"
            helperText={documentName ? `Selected: ${documentName}` : 'Trade / FSSAI license'}
            onChange={(e) => setDocumentName(e.target.files?.[0]?.name || '')}
          />
          <div>
            <Button type="submit">Submit Registration</Button>
          </div>
        </form>
      </Card>
    </div>
  );
}

export default ShopRegistrationPage;
