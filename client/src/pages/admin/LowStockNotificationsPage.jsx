import { useMemo, useState } from 'react';
import PageHeader from '../../components/common/PageHeader';
import Card from '../../components/common/Card';
import Notification from '../../components/common/Notification';
import Button from '../../components/common/Button';
import Dropdown from '../../components/common/Dropdown';
import EmptyState from '../../components/common/EmptyState';
import { useAdmin } from '../../context/AdminContext';

const ALERT_FILTER_OPTIONS = [
  { label: 'Low Stock Only', value: 'low_stock' },
  { label: 'Out of Stock Only', value: 'out_of_stock' },
];

function LowStockNotificationsPage() {
  const { lowStockAlerts, restockInventoryItem, dismissLowStockAlert } = useAdmin();
  const [filter, setFilter] = useState('');

  const filteredAlerts = useMemo(
    () =>
      lowStockAlerts.filter((alert) => !filter || alert.status === filter),
    [lowStockAlerts, filter]
  );

  return (
    <div className="stack-lg">
      <PageHeader
        title="Low-Stock Notifications"
        subtitle="Monitor products falling below shopkeeper threshold and trigger quick restock."
      />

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
                  variant="outline"
                  onClick={() => restockInventoryItem(alert.inventoryId, 10)}
                >
                  Restock +10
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
