import { useState } from 'react';
import PageHeader from '../../components/common/PageHeader';
import Card from '../../components/common/Card';
import Input from '../../components/common/Input';
import Dropdown from '../../components/common/Dropdown';
import Button from '../../components/common/Button';
import StatusBadge from '../../components/common/StatusBadge';
import Notification from '../../components/common/Notification';
import { useShopkeeper } from '../../context/ShopkeeperContext';

const AVAILABILITY_OPTIONS = [
  { label: 'Active (Accepting Orders)', value: 'active' },
  { label: 'Offline (Temporarily Closed)', value: 'offline' },
];

function ShopProfilePage() {
  const { shopProfile, updateShopProfile } = useShopkeeper();

  const [shopName, setShopName] = useState(shopProfile.shopName);
  const [ownerName, setOwnerName] = useState(shopProfile.ownerName);
  const [phone, setPhone] = useState(shopProfile.phone);
  const [email, setEmail] = useState(shopProfile.email);
  const [operatingHours, setOperatingHours] = useState(shopProfile.operatingHours);
  const [availability, setAvailability] = useState(shopProfile.availability);
  const [savedMsg, setSavedMsg] = useState('');

  const handleSave = (event) => {
    event.preventDefault();
    updateShopProfile({
      shopName: shopName.trim(),
      ownerName: ownerName.trim(),
      phone: phone.trim(),
      email: email.trim(),
      operatingHours: operatingHours.trim(),
      availability,
    });
    setSavedMsg('Shop profile updated.');
  };

  return (
    <div className="stack-lg">
      <PageHeader
        title="Shop Profile"
        subtitle="Manage store contact information, operating hours, and live store availability."
        actions={<StatusBadge status={shopProfile.verificationStatus} />}
      />

      {savedMsg && (
        <Notification variant="success" message={savedMsg} onDismiss={() => setSavedMsg('')} />
      )}

      <Card title="Store Profile Settings">
        <form className="grid grid-2" onSubmit={handleSave}>
          <Input
            id="sp-shop-name"
            label="Shop Name"
            value={shopName}
            onChange={(e) => setShopName(e.target.value)}
            required
          />
          <Input
            id="sp-owner-name"
            label="Owner Name"
            value={ownerName}
            onChange={(e) => setOwnerName(e.target.value)}
            required
          />
          <Input
            id="sp-phone"
            label="Contact Number"
            type="tel"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            required
          />
          <Input
            id="sp-email"
            label="Business Email"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />
          <Input
            id="sp-hours"
            label="Operating Hours"
            value={operatingHours}
            onChange={(e) => setOperatingHours(e.target.value)}
          />
          <Dropdown
            id="sp-availability"
            label="Store Availability"
            options={AVAILABILITY_OPTIONS}
            value={availability}
            onChange={(e) => setAvailability(e.target.value)}
          />
          <div>
            <Button type="submit">Save Profile</Button>
          </div>
        </form>
      </Card>
    </div>
  );
}

export default ShopProfilePage;
