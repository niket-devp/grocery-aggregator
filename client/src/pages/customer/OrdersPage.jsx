import PageHeader from '../../components/common/PageHeader';
import Card from '../../components/common/Card';
import Badge from '../../components/common/Badge';

function OrdersPage() {
  return (
    <div className="stack-lg">
      <PageHeader
        title="My Orders"
        subtitle="View recent orders, inspect item details, track live status, and rate delivered products."
      />

      <Card
        title="Order History & Live Tracking"
        subtitle="Order cards with Placed → Accepted → Packed → Out for Delivery → Delivered tracking will render here."
      >
        <div className="row-wrap">
          <Badge variant="info">Status Tracking</Badge>
          <Badge variant="success">Product Ratings (Post-Delivery)</Badge>
        </div>
      </Card>
    </div>
  );
}

export default OrdersPage;
