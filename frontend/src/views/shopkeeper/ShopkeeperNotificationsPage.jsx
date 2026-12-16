'use client';

import Link from 'next/link';
import PageHeader from '../../components/common/PageHeader';
import Card from '../../components/common/Card';
import Button from '../../components/common/Button';
import Notification from '../../components/common/Notification';
import EmptyState from '../../components/common/EmptyState';
import StatusBadge from '../../components/common/StatusBadge';
import { useShopkeeperAccess } from '../../context/ShopAccessContext';
import { useShopkeeper } from '../../context/ShopkeeperContext';

function ShopkeeperNotificationsPage() {
  const shopAccess = useShopkeeperAccess();
  const { myProducts } = useShopkeeper();

  const adminAlerts = shopAccess?.shopStockAlerts || [];
  const storeLowStock = myProducts.filter((item) => item.stock <= item.threshold);

  return (
    <div className="stack-lg">
      <PageHeader
        title="Shopkeeper Notifications"
        subtitle="View low-stock alerts sent by Admin and local store inventory warnings."
        actions={
          <Link href="/shopkeeper/inventory">
            <Button size="sm">Update Inventory</Button>
          </Link>
        }
      />

      <Card
        title="Admin Low-Stock Alerts"
        subtitle="Alerts escalated by Platform Admin requiring stock updates from your shop."
      >
        {adminAlerts.length > 0 ? (
          <div className="stack-md">
            {adminAlerts.map((alert) => (
              <div key={alert.id} className="stack-sm">
                <Notification
                  variant={alert.status === 'out_of_stock' ? 'danger' : 'warning'}
                  title={alert.title}
                  message={alert.message}
                  timestamp={`Received on ${alert.createdAt}`}
                  onDismiss={() => shopAccess?.dismissShopAlert(alert.id)}
                  action={
                    <div className="row-wrap">
                      <StatusBadge status={alert.read ? 'neutral' : 'active'}>
                        {alert.read ? 'Read' : 'New'}
                      </StatusBadge>
                      <Link href="/shopkeeper/inventory">
                        <Button size="sm" variant="outline">
                          Update Stock
                        </Button>
                      </Link>
                      {!alert.read && (
                        <Button
                          size="sm"
                          variant="secondary"
                          onClick={() => shopAccess?.markShopAlertRead(alert.id)}
                        >
                          Mark Read
                        </Button>
                      )}
                    </div>
                  }
                />
              </div>
            ))}
          </div>
        ) : (
          <EmptyState
            icon="🔔"
            title="No Admin alerts right now"
            description="When Admin sends a low-stock alert for your shop inventory, it will appear here."
          />
        )}
      </Card>

      <Card
        title="Store Stock Threshold Warnings"
        subtitle="Automatic reminders for products currently at or below your threshold."
      >
        {storeLowStock.length > 0 ? (
          <div className="stack-sm">
            {storeLowStock.map((item) => (
              <Notification
                key={item.id}
                variant={item.stock <= 0 ? 'danger' : 'warning'}
                title={item.name}
                message={`Only ${item.stock} units left (min ${item.threshold}).`}
                action={
                  <Link href="/shopkeeper/inventory">
                    <Button size="sm" variant="secondary">
                      Update Stock
                    </Button>
                  </Link>
                }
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
