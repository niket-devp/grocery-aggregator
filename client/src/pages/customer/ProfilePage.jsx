import { useState } from 'react';
import PageHeader from '../../components/common/PageHeader';
import Card from '../../components/common/Card';
import StatCard from '../../components/common/StatCard';
import Input from '../../components/common/Input';
import Button from '../../components/common/Button';
import Notification from '../../components/common/Notification';
import StatusBadge from '../../components/common/StatusBadge';
import { useCustomer } from '../../context/CustomerContext';

function ProfilePage() {
  const { customer, orders, ratings, updateProfile, addAddress } = useCustomer();

  const [name, setName] = useState(customer.name);
  const [email, setEmail] = useState(customer.email);
  const [phone, setPhone] = useState(customer.phone);
  const [defaultPincode, setDefaultPincode] = useState(customer.defaultPincode || '');
  const [savedMsg, setSavedMsg] = useState('');

  const [addrLabel, setAddrLabel] = useState('');
  const [addrStreet, setAddrStreet] = useState('');
  const [addrCity, setAddrCity] = useState('');
  const [addrPincode, setAddrPincode] = useState('');
  const [addrError, setAddrError] = useState('');

  const handleProfileSave = (event) => {
    event.preventDefault();
    updateProfile({
      name: name.trim(),
      email: email.trim(),
      phone: phone.trim(),
      defaultPincode: defaultPincode.trim(),
    });
    setSavedMsg('Profile details updated.');
  };

  const handleAddAddress = (event) => {
    event.preventDefault();
    if (!addrLabel.trim() || !addrStreet.trim() || !addrCity.trim() || !/^\d{6}$/.test(addrPincode.trim())) {
      setAddrError('Fill all address fields with a valid 6-digit pincode.');
      return;
    }
    setAddrError('');
    addAddress({
      label: addrLabel.trim(),
      fullName: customer.name,
      phone: customer.phone,
      street: addrStreet.trim(),
      city: addrCity.trim(),
      pincode: addrPincode.trim(),
    });
    setAddrLabel('');
    setAddrStreet('');
    setAddrCity('');
    setAddrPincode('');
  };

  return (
    <div className="stack-lg">
      <PageHeader
        title="Customer Profile"
        subtitle="Manage your personal details, default pincode, and saved delivery addresses."
      />

      <div className="grid grid-3">
        <StatCard label="Orders Placed" value={`${orders.length}`} hint="Across partner shops" />
        <StatCard label="Saved Addresses" value={`${customer.addresses.length}`} hint="Ready for checkout" />
        <StatCard label="Product Ratings" value={`${ratings.length}`} hint="Verified purchases" />
      </div>

      {savedMsg && (
        <Notification variant="success" message={savedMsg} onDismiss={() => setSavedMsg('')} />
      )}

      <div className="grid grid-2">
        <Card title="Personal Information">
          <form className="stack-md" onSubmit={handleProfileSave}>
            <Input id="prof-name" label="Full Name" value={name} onChange={(e) => setName(e.target.value)} required />
            <Input id="prof-email" label="Email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
            <Input id="prof-phone" label="Phone Number" type="tel" value={phone} onChange={(e) => setPhone(e.target.value)} required />
            <Input
              id="prof-pincode"
              label="Default Pincode"
              maxLength={6}
              value={defaultPincode}
              onChange={(e) => setDefaultPincode(e.target.value)}
            />
            <Button type="submit">Save Profile</Button>
          </form>
        </Card>

        <Card title="Saved Addresses">
          <div className="stack-md">
            {customer.addresses.map((addr) => (
              <div
                key={addr.id}
                style={{
                  paddingBottom: '0.75rem',
                  borderBottom: '1px solid var(--color-border)',
                }}
              >
                <div className="row-between">
                  <strong>{addr.label}</strong>
                  <StatusBadge variant="info">{addr.pincode}</StatusBadge>
                </div>
                <p className="text-muted">
                  {addr.street}, {addr.city}
                </p>
              </div>
            ))}

            <form className="stack-sm" onSubmit={handleAddAddress} noValidate>
              <strong>Add New Address</strong>
              <Input label="Label (Home / Office)" value={addrLabel} onChange={(e) => setAddrLabel(e.target.value)} />
              <Input label="Street" value={addrStreet} onChange={(e) => setAddrStreet(e.target.value)} />
              <div className="grid grid-2">
                <Input label="City" value={addrCity} onChange={(e) => setAddrCity(e.target.value)} />
                <Input label="Pincode" maxLength={6} value={addrPincode} onChange={(e) => setAddrPincode(e.target.value)} />
              </div>
              {addrError && <Notification variant="warning" message={addrError} />}
              <Button type="submit" variant="outline">
                Add Address
              </Button>
            </form>
          </div>
        </Card>
      </div>
    </div>
  );
}

export default ProfilePage;
