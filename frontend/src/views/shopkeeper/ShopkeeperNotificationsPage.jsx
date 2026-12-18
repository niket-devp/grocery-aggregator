'use client';

import Link from 'next/link';
import PageHeader from '../../components/common/PageHeader';
import Card from '../../components/common/Card';
import Button from '../../components/common/Button';
import EmptyState from '../../components/common/EmptyState';
import NotificationTypeCard from '../../components/domain/NotificationTypeCard';
import { useShopkeeperAccess } from '../../context/ShopAccessContext';
import { useShopkeeper } from '../../context/ShopkeeperContext';

function 
ShopkeeperNotificationsPage() {
  const shopAccess = useShopkeeperAccess();
  const {
    myProducts,
    shopNotifications = [],
    markBackendNotificationRead,
    deleteBackendNotification,
  } = useShopkeeper();

  const adminAlerts = [
    ...(shopAccess?.shopStockAlerts || []).map((a) => ({
      ...a,
      type: a.type || 'low_stock_alert',
      productName: a.productName || a.product || '',
      source: 'local',
    })),
    ...shopNotifications.map((n) => ({ ...n, source: 'backend' })),
  ];
  const storeLowStock = myProducts.filter((item) => item.stock <= item.threshold);

  return (
    <div className="stack-lg">
      <PageHeader
        title="Shopkeeper Notifications"
        subtitle="View low-stock alerts, store status updates, and issued shopkeeper credentials."
        actions={
          <Link href="/shopkeeper/inventory">
            <Button size="sm">Update Inventory</Button>
          </Link>
        }
      />

      <Card
        title="Platform Notifications & Low-Stock Alerts"
        subtitle="Each notification type displays its dedicated status, credentials, or inventory layout."
      >
        {adminAlerts.length > 0 ? (
          <div className="stack-md">
            {adminAlerts.map((alert) => (
              <NotificationTypeCard
                key={alert.id}
                notif={alert}
                portal="shopkeeper"
                markReadLabel="Mark Read"
                onMarkRead={() =>
                  alert.source === 'backend'
                    ? markBackendNotificationRead(alert.id)
                    : shopAccess?.markShopAlertRead(alert.id)
                }
                onDismiss={() =>
                  alert.source === 'backend'
                    ? deleteBackendNotification(alert.id)
                    : shopAccess?.dismissShopAlert(alert.id)
                }
              />
            ))}
          </div>
        ) : (
          <EmptyState
            icon="🔔"
            title="No notifications right now"
            description="Low-stock alerts, shop status changes, and credentials issued by Admin will appear here."
          />
        )}
      </Card>

      <Card
        title="Store Stock Threshold Warnings"
        subtitle="Automatic reminders for products currently at or below your threshold."
      >
        {storeLowStock.length > 0 ? (
          <div className="stack-md">
            {storeLowStock.map((item) => (
              <NotificationTypeCard
                key={item.id}
                portal="shopkeeper"
                notif={{
                  id: `threshold-${item.id}`,
                  type: item.stock <= 0 ? 'out_of_stock' : 'low_stock_alert',
                  status: item.stock <= 0 ? 'out_of_stock' : 'low_stock',
                  productName: item.name,
                  stock: item.stock,
                  threshold: item.threshold,
                  title: item.name,
                  message: `Only ${item.stock} units left (min ${item.threshold}). Please restock promptly.`,
                  read: false,
                }}
              />
            ))}
          </div>
        ) : (
          <p className="text-muted">All store items are above threshold.</p>
        )}
      </Card>
    </div>
  );
}

export default ShopkeeperNotificationsPage;
