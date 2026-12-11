import PageHeader from '../../components/common/PageHeader';
import StatCard from '../../components/common/StatCard';
import Card from '../../components/common/Card';
import Badge from '../../components/common/Badge';

function AdminDashboardPage() {
  return (
    <div className="stack-lg">
      <PageHeader
        title="Admin Dashboard"
        subtitle="Platform overview, active order queues, and low-stock notifications."
      />

      <div className="grid grid-4">
        <StatCard label="Active Shopkeepers" value="0" hint="Pending approvals & verified" />
        <StatCard label="Master Products" value="0" hint="Common grocery catalog" />
        <StatCard label="Low-Stock Alerts" value="0" hint="Shop inventory below threshold" />
        <StatCard label="Orders Pending Dispatch" value="0" hint="Ready for delivery assignment" />
      </div>

      <Card
        title="Low-Stock Notification Center"
        subtitle="Real-time alerts when any shopkeeper's product stock drops below threshold."
      >
        <Badge variant="neutral">No active low-stock alerts</Badge>
      </Card>
    </div>
  );
}

export default AdminDashboardPage;
