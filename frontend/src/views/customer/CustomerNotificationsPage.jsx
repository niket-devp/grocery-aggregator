'use client';

import { useEffect } from 'react';
import Link from 'next/link';
import PageHeader from '../../components/common/PageHeader';
import Button from '../../components/common/Button';
import EmptyState from '../../components/common/EmptyState';
import NotificationTypeCard from '../../components/domain/NotificationTypeCard';
import { useCustomer } from '../../context/CustomerContext';
import { useShopkeeperAccess } from '../../context/ShopAccessContext';
import { useDelivery } from '../../context/DeliveryContext';

function CustomerNotificationsPage() {
  const {
    customer,
    isAuthenticated,
    customerNotifications,
    syncBackendNotifications,
    markCustomerNotificationRead,
    dismissCustomerNotification,
  } = useCustomer();
  const shopAccess = useShopkeeperAccess();
  const delivery = useDelivery();

  useEffect(() => {
    if (isAuthenticated) {
      syncBackendNotifications?.();
    }
  }, [isAuthenticated]);

  const userEmail = customer.email.toLowerCase();
  const shopNotifications = isAuthenticated
    ? (shopAccess?.notifications || [])
        .filter((notif) => !notif.recipientEmail || notif.recipientEmail === userEmail)
        .map((n) => ({ ...n, _source: 'local_shop' }))
    : [];
  const deliveryNotifications = isAuthenticated
    ? (delivery?.partnerNotifications || [])
        .filter((notif) => !notif.recipientEmail || notif.recipientEmail === userEmail)
        .map((n) => ({ ...n, _source: 'local_delivery' }))
    : [];
  const backendAndStockNotifications = customerNotifications.map((n) => ({
    ...n,
    _source: 'customer',
  }));

  const seenIds = new Set();
  const allNotifications = [
    ...backendAndStockNotifications,
    ...deliveryNotifications,
    ...shopNotifications,
  ].filter((item) => {
    if (!item?.id || seenIds.has(item.id)) return false;
    seenIds.add(item.id);
    return true;
  });

  if (!isAuthenticated && allNotifications.length === 0) {
    return (
      <div className="stack-lg">
        <PageHeader
          title="Notifications"
          subtitle="View out-of-stock alerts, store status updates, or sign in for Shopkeeper and Delivery Partner approval credentials."
        />
        <EmptyState
          icon="🔔"
          title="No notifications yet"
          description="Click Notify Me on any out-of-stock product to track restocks here, or sign in to view approval credentials."
          action={
            <div className="row-wrap">
              <Link href="/products">
                <Button variant="outline">Browse Products</Button>
              </Link>
              <Link href="/login?redirect=/notifications">
                <Button>Sign In</Button>
              </Link>
            </div>
          }
        />
      </div>
    );
  }

  return (
    <div className="stack-lg">
      <PageHeader
        title="Notifications"
        subtitle={
          isAuthenticated
            ? `Alerts, store status updates, and approval credentials for ${customer.email}`
            : 'Out-of-stock product alerts and notifications'
        }
        actions={
          isAuthenticated && (
            <Button size="sm" variant="outline" onClick={() => syncBackendNotifications?.()}>
              Refresh
            </Button>
          )
        }
      />

      {allNotifications.length > 0 ? (
        <div className="stack-md">
          {allNotifications.map((notif) => (
            <NotificationTypeCard
              key={notif.id}
              notif={notif}
              portal="customer"
              markReadLabel="Mark as Read"
              onMarkRead={() => {
                if (notif._source === 'local_delivery') {
                  delivery?.markPartnerNotificationRead(notif.id);
                } else if (notif._source === 'local_shop') {
                  shopAccess?.markNotificationRead(notif.id);
                } else {
                  markCustomerNotificationRead(notif.id);
                }
              }}
              onDismiss={
                notif._source === 'customer'
                  ? () => dismissCustomerNotification(notif.id)
                  : notif._source === 'local_delivery'
                    ? () => delivery?.dismissPartnerNotification(notif.id)
                    : () => shopAccess?.dismissNotification(notif.id)
              }
            />
          ))}
        </div>
      ) : (
        <EmptyState
          icon="🔔"
          title="No notifications yet"
          description="Out-of-stock alerts, store status updates, and Admin approval credentials for Shopkeeper or Delivery Partner will appear here."
          action={
            <div className="row-wrap">
              <Link href="/register-shop">
                <Button variant="outline">Register Your Shop</Button>
              </Link>
              <Link href="/delivery/register">
                <Button variant="outline">Register as Delivery Partner</Button>
              </Link>
            </div>
          }
        />
      )}
    </div>
  );
}

export default CustomerNotificationsPage;
