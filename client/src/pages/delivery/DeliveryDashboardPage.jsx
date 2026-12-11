import PageHeader from '../../components/common/PageHeader';
import StatCard from '../../components/common/StatCard';
import Card from '../../components/common/Card';

function DeliveryDashboardPage() {
  return (
    <div className="stack-lg">
      <PageHeader
        title="Delivery Overview"
        subtitle="Check newly assigned deliveries, active pickups, and today's earnings."
      />

      <div className="grid grid-3">
        <StatCard label="Assigned Orders" value="0" hint="Ready for pickup or delivery" />
        <StatCard label="Completed Today" value="0" hint="Delivered orders" />
        <StatCard label="Total Earnings" value="₹0.00" hint="Based on delivery partner margin" />
      </div>

      <Card
        title="Active Shift Summary"
        subtitle="Assigned pickup and drop-off tasks will appear in Assigned Orders."
      >
        <p className="text-muted">No active deliveries right now.</p>
      </Card>
    </div>
  );
}

export default DeliveryDashboardPage;
