import PageHeader from '../../components/common/PageHeader';
import Card from '../../components/common/Card';

function OrderDispatchPage() {
  return (
    <div className="stack-lg">
      <PageHeader
        title="Orders & Dispatch"
        subtitle="Assign delivery partners and reassign orders between shopkeepers or riders when required."
      />

      <Card
        title="Active Order Queue"
        subtitle="Controls for assigning delivery partners and reassigning rejected/delayed orders."
      >
        <p className="text-muted">Active platform orders will appear here.</p>
      </Card>
    </div>
  );
}

export default OrderDispatchPage;
