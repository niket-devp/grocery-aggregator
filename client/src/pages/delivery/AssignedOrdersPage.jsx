import PageHeader from '../../components/common/PageHeader';
import Card from '../../components/common/Card';
import Badge from '../../components/common/Badge';

function AssignedOrdersPage() {
  return (
    <div className="stack-lg">
      <PageHeader
        title="Assigned Orders"
        subtitle="View pickup shop and customer delivery details, confirm pickup, and update delivery status."
      />

      <Card
        title="Delivery Queue"
        subtitle="Status workflow: Assigned → Confirm Pickup → Out for Delivery → Delivered."
      >
        <div className="row-wrap">
          <Badge variant="info">Pickup Details</Badge>
          <Badge variant="warning">Confirm Pickup</Badge>
          <Badge variant="success">Mark Delivered</Badge>
        </div>
      </Card>
    </div>
  );
}

export default AssignedOrdersPage;
