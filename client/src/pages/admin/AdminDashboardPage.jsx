import { useState } from 'react';
import PageHeader from '../../components/common/PageHeader';
import StatCard from '../../components/common/StatCard';
import Card from '../../components/common/Card';
import Notification from '../../components/common/Notification';
import { MOCK_LOW_STOCK_ALERTS } from '../../data/mockData';

function AdminDashboardPage() {
  const [alerts, setAlerts] = useState(MOCK_LOW_STOCK_ALERTS);

  return (
    <div className="stack-lg">
      <PageHeader
        title="Admin Dashboard"
        subtitle="Platform overview, active order queues, and low-stock notifications."
      />

      <div className="grid grid-4">
        <StatCard label="Active Shopkeepers" value="3" hint="2 active • 1 pending" />
        <StatCard label="Master Products" value="4" hint="Common grocery catalog" />
        <StatCard label="Low-Stock Alerts" value={`${alerts.length}`} hint="Shop inventory below threshold" />
        <StatCard label="Orders Pending Dispatch" value="2" hint="Ready for delivery assignment" />
      </div>

      <Card
        title="Low-Stock Notification Center"
        subtitle="Real-time alerts when any shopkeeper's product stock drops below threshold."
      >
        <div className="stack-sm">
          {alerts.map((alert) => (
            <Notification
              key={alert.id}
              variant={alert.variant}
              title={alert.title}
              message={alert.message}
              timestamp={alert.timestamp}
              onDismiss={() => setAlerts((prev) => prev.filter((a) => a.id !== alert.id))}
            />
          ))}
        </div>
      </Card>
    </div>
  );
}

export default AdminDashboardPage;
