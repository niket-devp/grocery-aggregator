'use client';

import { useEffect, useState } from 'react';
import PageHeader from '../../components/common/PageHeader';
import Card from '../../components/common/Card';
import Input from '../../components/common/Input';
import Button from '../../components/common/Button';
import Notification from '../../components/common/Notification';
import StatusBadge from '../../components/common/StatusBadge';
import { mergeSelectedFiles } from '../../apiService/uploadApi';
import { useShopkeeper } from '../../context/ShopkeeperContext';

function ShopRegistrationPage() {
  const { shopProfile, registerShopDetails } = useShopkeeper();

  const [shopName, setShopName] = useState(shopProfile.shopName || '');
  const [gstNumber, setGstNumber] = useState(shopProfile.gstNumber || '');
  const [address, setAddress] = useState(shopProfile.address || '');
  const [city, setCity] = useState(shopProfile.city || '');
  const [pincode, setPincode] = useState(shopProfile.pincode || '');
  const [photoFiles, setPhotoFiles] = useState([]);
  const [documentFiles, setDocumentFiles] = useState([]);
  const [errors, setErrors] = useState({});
  const [submitError, setSubmitError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  useEffect(() => {
    if (shopProfile.shopName) setShopName(shopProfile.shopName);
    if (shopProfile.gstNumber) setGstNumber(shopProfile.gstNumber);
    if (shopProfile.address) setAddress(shopProfile.address);
    if (shopProfile.city) setCity(shopProfile.city);
    if (shopProfile.pincode) setPincode(shopProfile.pincode);
  }, [shopProfile]);

  const handleSubmit = async (event) => {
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
    setSubmitError('');
    setSubmitting(true);
    const res = await registerShopDetails(
      {
        shopName: shopName.trim(),
        gstNumber: gstNumber.trim().toUpperCase(),
        address: address.trim(),
        city: city.trim(),
        pincode: pincode.trim(),
        photoName: photoFiles.map((f) => f.name).join(', ') || shopProfile.photoName || 'storefront.jpg',
        documentName:
          documentFiles.map((f) => f.name).join(', ') || shopProfile.documentName || 'business-doc.pdf',
      },
      {
        photoFile: photoFiles[0] || null,
        photoFiles,
        documentFile: documentFiles[0] || null,
        documentFiles,
      }
    );
    setSubmitting(false);
    if (res?.ok === false) {
      setSubmitError(res.error || 'Could not update registration details.');
      return;
    }
    setSubmitted(true);
  };

  return (
    <div className="stack-lg">
      <PageHeader
        title="Shop Registration & Documents"
        subtitle="Register your shop with GST number, address, store photo, and required KYC documents."
        actions={<StatusBadge status={shopProfile.verificationStatus} />}
      />

      {submitError && (
        <Notification variant="danger" message={submitError} onDismiss={() => setSubmitError('')} />
      )}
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
          <div className="stack-sm">
            <Input
              id="shop-photo"
              label="Shop Photo"
              type="file"
              accept="image/*"
              multiple
              helperText={
                photoFiles.length > 0
                  ? `Selected (${photoFiles.length}): ${photoFiles.map((f) => f.name).join(', ')}`
                  : shopProfile.photoName
                    ? `Current: ${shopProfile.photoName}`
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
              id="shop-doc"
              label="Business Document (PDF/Image)"
              type="file"
              accept=".pdf,image/*"
              multiple
              helperText={
                documentFiles.length > 0
                  ? `Selected (${documentFiles.length}): ${documentFiles.map((f) => f.name).join(', ')}`
                  : shopProfile.documentName
                    ? `Current: ${shopProfile.documentName}`
                    : 'Trade / FSSAI license (PDF or image)'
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
          <div>
            <Button type="submit" loading={submitting}>
              Submit Registration
            </Button>
          </div>
        </form>
      </Card>
    </div>
  );
}

export default ShopRegistrationPage;
