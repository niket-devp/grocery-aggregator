'use client';

import { useState } from 'react';
import PageHeader from '../../components/common/PageHeader';
import Input from '../../components/common/Input';
import Dropdown from '../../components/common/Dropdown';
import StatusBadge from '../../components/common/StatusBadge';
import ProfilePanel from '../../components/domain/ProfilePanel';
import { useShopkeeper } from '../../context/ShopkeeperContext';
import { useShopkeeperAccess } from '../../context/ShopAccessContext';

const AVAILABILITY_OPTIONS = [
  { label: 'Active (Accepting Orders)', value: 'active' },
  { label: 'Offline (Temporarily Closed)', value: 'offline' },
];

function ShopProfilePage() {
  const { shopProfile, updateShopProfile } = useShopkeeper();
  const shopAccess = useShopkeeperAccess();

  const [shopName, setShopName] = useState(shopProfile.shopName || '');
  const [operatingHours, setOperatingHours] = useState(shopProfile.operatingHours || '');
  const [availability, setAvailability] = useState(shopProfile.availability || 'active');

  const mappedProfile = {
    name: shopProfile.ownerName,
    username: shopProfile.username,
    email: shopProfile.email,
    phone: shopProfile.phone,
    address: shopProfile.address,
    photoUrl: shopProfile.photoUrl,
    notificationsEnabled: shopProfile.notificationsEnabled,
  };

  return (
    <div className="stack-lg">
      <PageHeader
        title="Shop Profile"
        subtitle="Manage owner details, store hours, notifications, and live store availability."
        actions={<StatusBadge status={shopProfile.verificationStatus} />}
      />

      <ProfilePanel
        profile={mappedProfile}
        isAuthenticated={Boolean(shopAccess?.isShopkeeperAuthenticated)}
        loginPath="/shopkeeper/login"
        onSaveProfile={(payload) =>
          updateShopProfile({
            ownerName: payload.name,
            username: payload.username,
            email: payload.email,
            phone: payload.phone,
            address: payload.address,
            photoUrl: payload.photoUrl,
            notificationsEnabled: payload.notificationsEnabled,
            shopName: (shopName || '').trim() || shopProfile.shopName,
            operatingHours: (operatingHours || '').trim() || shopProfile.operatingHours,
            availability,
          })
        }
        onToggleNotifications={(checked) =>
          updateShopProfile({ notificationsEnabled: checked })
        }
        onLogout={() => shopAccess?.logoutShopkeeper()}
        onResetExtra={() => {
          setShopName(shopProfile.shopName);
          setOperatingHours(shopProfile.operatingHours);
          setAvailability(shopProfile.availability);
        }}
        renderExtraFields={({ isEditing }) => (
          <>
            <Input
              id="sp-shop-name"
              label="Shop Name"
              value={shopName}
              onChange={(e) => setShopName(e.target.value)}
              disabled={!isEditing}
              required
            />
            <Input
              id="sp-hours"
              label="Operating Hours"
              value={operatingHours}
              onChange={(e) => setOperatingHours(e.target.value)}
              disabled={!isEditing}
            />
            <Dropdown
              id="sp-availability"
              label="Store Availability"
              options={AVAILABILITY_OPTIONS}
              value={availability}
              onChange={(e) => setAvailability(e.target.value)}
              disabled={!isEditing}
            />
          </>
        )}
      />
    </div>
  );
}

export default ShopProfilePage;
