'use client';

import { useMemo, useState } from 'react';
import PageHeader from '../../components/common/PageHeader';
import Card from '../../components/common/Card';
import Notification from '../../components/common/Notification';
import Button from '../../components/common/Button';
import Dropdown from '../../components/common/Dropdown';
import EmptyState from '../../components/common/EmptyState';
import { useAdmin } from '../../context/AdminContext';

import { useShopkeeperAccess } from '../../context/ShopAccessContext';

const ALERT_FILTER_OPTIONS = [
  { label: 'Low Stock Only', value: 'low_stock' },
  { label: 'Out of Stock Only', value: 'out_of_stock' },
];

function LowStockNotificationsPage() {
  const {
    lowStockAlerts,
    dismissLowStockAlert,
    sentAlertInventoryIds = [],
    sendLowStockAlertToShop,
  } = useAdmin();
  const shopAccess = useShopkeeperAccess();
  const [filter, setFilter] = useState('');
  const [feedback, setFeedback] = useState(null);

  const sentAlertIds = new Set([
    ...sentAlertInventoryIds,
    ...(shopAccess?.shopStockAlerts || []).map((alert) => alert.inventoryId),
  ]);

  const filteredAlerts = useMemo(
    () =>
      lowStockAlerts.filter((alert) => !filter || alert.status === filter),
    [lowStockAlerts, filter]
  );

  const handleSendShopAlert = async (alert) => {
    const res = await sendLowStockAlertToShop({
      inventoryId: alert.inventoryId,
      shopId: alert.shopId,
      shopName: alert.shopName,
      product: alert.product,
      stock: alert.stock,
      threshold: alert.threshold,
      status: alert.status,
    });
    if (res?.ok === false) {
      setFeedback({ variant: 'danger', text: res.error || 'Could not send alert.' });
      return;
    }
    shopAccess?.sendShopLowStockAlert({
      inventoryId: alert.inventoryId,
      shopName: alert.shopName,
      product: alert.product,
      stock: alert.stock,
      threshold: alert.threshold,
      status: alert.status,
    });
    setFeedback({
      variant: 'success',
      text: `Sent low-stock alert to ${alert.shopName} for ${alert.product}.`,
    });
  };

  return (
    <div className="stack-lg">
      <PageHeader
        title="Low-Stock Notifications"
        subtitle="Monitor products falling below shopkeeper threshold and send alerts to shopkeepers."
      />

      {feedback && (
        <Notification
          variant={feedback.variant}
          message={feedback.text}
          onDismiss={() => setFeedback(null)}
        />
      )}

      <Card>
        <div className="grid grid-2">
          <Dropdown
            id="alert-severity-filter"
            label="Alert Severity"
            placeholder="All Alerts"
            options={ALERT_FILTER_OPTIONS}
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
          />
        </div>
      </Card>

      {filteredAlerts.length > 0 ? (
        <div className="stack-md">
          {filteredAlerts.map((alert) => (
            <Notification
              key={alert.id}
              variant={alert.variant}
              title={alert.title}
              message={alert.message}
              onDismiss={() => dismissLowStockAlert(alert.id)}
              action={
                <Button
                  size="sm"
                  variant={sentAlertIds.has(alert.inventoryId) ? 'secondary' : 'outline'}
                  onClick={() => handleSendShopAlert(alert)}
                >
                  {sentAlertIds.has(alert.inventoryId) ? 'Alert Sent' : 'Alert Shopkeeper'}
                </Button>
              }
            />
          ))}
        </div>
      ) : (
        <EmptyState
          icon="✅"
          title="No low-stock notifications"
          description="All shopkeeper product levels match healthy thresholds."
        />
      )}
    </div>
  );
}

export default LowStockNotificationsPage;
