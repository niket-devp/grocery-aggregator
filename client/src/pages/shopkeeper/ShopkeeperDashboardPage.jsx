import PageHeader from '../../components/common/PageHeader';
import StatCard from '../../components/common/StatCard';
import Card from '../../components/common/Card';

function ShopkeeperDashboardPage() {
  return (
    <div className="stack-lg">
      <PageHeader
        title="Shopkeeper Dashboard"
        subtitle="Monitor incoming customer orders, inventory status, and daily sales."
      />

      <div className="grid grid-4">
        <StatCard label="Incoming Orders" value="0" hint="Awaiting accept / reject" />
        <StatCard label="Orders to Pack" value="0" hint="Accepted orders" />
        <StatCard label="Active Products" value="0" hint="Accepted from catalog" />
        <StatCard label="Today's Revenue" value="₹0" hint="Completed orders" />
      </div>

      <Card
        title="Quick Actions"
        subtitle="Use the sidebar to manage your shop registration, catalog permissions, prices, inventory, and orders."
      >
        <p className="text-muted">Ready for shopkeeper API endpoints.</p>
      </Card>
    </div>
  );
}

export default ShopkeeperDashboardPage;
