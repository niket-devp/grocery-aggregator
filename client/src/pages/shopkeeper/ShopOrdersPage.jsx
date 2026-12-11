import PageHeader from '../../components/common/PageHeader';
import Card from '../../components/common/Card';
import Badge from '../../components/common/Badge';

function ShopOrdersPage() {
  return (
    <div className="stack-lg">
      <PageHeader
        title="Shop Orders"
        subtitle="Accept or reject incoming orders, pack accepted orders, and update order status."
      />

      <Card title="Order Fulfillment Queue">
        <div className="row-wrap">
          <Badge variant="warning">Pending Acceptance</Badge>
          <Badge variant="info">Accepted (To Pack)</Badge>
          <Badge variant="success">Packed (Ready for Pickup)</Badge>
        </div>
      </Card>
    </div>
  );
}

export default ShopOrdersPage;
