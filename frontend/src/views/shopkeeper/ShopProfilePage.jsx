'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import PageHeader from '../../components/common/PageHeader';
import Card from '../../components/common/Card';
import Button from '../../components/common/Button';
import Input from '../../components/common/Input';
import Dropdown from '../../components/common/Dropdown';
import StatusBadge from '../../components/common/StatusBadge';
import ProfilePanel from '../../components/domain/ProfilePanel';
import NotificationTypeCard from '../../components/domain/NotificationTypeCard';
import { useShopkeeper } from '../../context/ShopkeeperContext';
import { useShopkeeperAccess } from '../../context/ShopAccessContext';

const AVAILABILITY_OPTIONS = [
  { label: 'Active (Accepting Orders)', value: 'active' },
  { label: 'Offline (Temporarily Closed)', value: 'offline' },
];

function ShopProfilePage() {
  const {
    shopProfile,
    updateShopProfile,
    changeShopPassword,
    shopNotifications = [],
    markBackendNotificationRead,
    deleteBackendNotification,
  } = useShopkeeper();
  const shopAccess = useShopkeeperAccess();

  const [shopName, setShopName] = useState(shopProfile.shopName || '');
  const [operatingHours, setOperatingHours] = useState(shopProfile.operatingHours || '');
  const [availability, setAvailability] = useState(shopProfile.availability || 'active');

  useEffect(() => {
    setShopName(shopProfile.shopName || '');
    setOperatingHours(shopProfile.operatingHours || '');
    setAvailability(shopProfile.availability || 'active');
  }, [shopProfile.shopName, shopProfile.operatingHours, shopProfile.availability]);

  const mappedProfile = {
    name: shopProfile.ownerName,
    username: shopProfile.username,
    email: shopProfile.email,
    phone: shopProfile.phone,
    address: shopProfile.address,
    photoUrl: shopProfile.photoUrl,
    notificationsEnabled: shopProfile.notificationsEnabled,
  };

  const recentNotifications = [
    ...shopNotifications.map((n) => ({ ...n, source: 'backend' })),
    ...(shopAccess?.notifications || [])
      .filter((n) => {
        const emailKey = (shopProfile.email || shopAccess?.loggedInShopEmail || '').toLowerCase();
        return !emailKey || !n.recipientEmail || n.recipientEmail === emailKey;
      })
      .map((n) => ({ ...n, source: 'local' })),
    ...(shopAccess?.shopStockAlerts || []).map((a) => ({
      ...a,
      type: a.type || 'low_stock_alert',
      productName: a.productName || a.product || '',
      source: 'local_stock',
    })),
  ].slice(0, 5);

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
        onChangePassword={changeShopPassword}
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

      <Card
        title="Shop Approval & Platform Notifications"
        subtitle="Approval alerts, store state updates, and low-stock messages from Admin."
        actions={
          <Link href="/shopkeeper/notifications">
            <Button size="sm" variant="outline">
              View All Notifications
            </Button>
          </Link>
        }
      >
        {recentNotifications.length > 0 ? (
          <div className="stack-md">
            {recentNotifications.map((notif) => (
              <NotificationTypeCard
                key={notif.id}
                notif={notif}
                portal="shopkeeper"
                markReadLabel="Mark Read"
                onMarkRead={() => {
                  if (notif.source === 'backend') {
                    markBackendNotificationRead(notif.id);
                  } else if (notif.source === 'local_stock') {
                    shopAccess?.markShopAlertRead(notif.id);
                  } else {
                    shopAccess?.markNotificationRead(notif.id);
                  }
                }}
                onDismiss={() =>
                  notif.source === 'backend'
                    ? deleteBackendNotification(notif.id)
                    : notif.source === 'local_stock'
                      ? shopAccess?.dismissShopAlert(notif.id)
                      : shopAccess?.dismissNotification(notif.id)
                }
              />
            ))}
          </div>
        ) : (
          <p className="text-muted">
            No notifications yet. Admin approval updates and stock alerts will appear here.
          </p>
        )}
      </Card>
    </div>
  );
}

export default ShopProfilePage;
