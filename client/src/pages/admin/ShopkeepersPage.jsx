import PageHeader from '../../components/common/PageHeader';
import Card from '../../components/common/Card';
import Button from '../../components/common/Button';

function ShopkeepersPage() {
  return (
    <div className="stack-lg">
      <PageHeader
        title="Shopkeeper Management"
        subtitle="Add, update, remove, and verify registered shopkeepers and their KYC documents."
        actions={<Button>Add Shopkeeper</Button>}
      />

      <Card
        title="Registered Shopkeepers"
        subtitle="Shopkeeper directory, verification documents, and approval actions will render here."
      >
        <p className="text-muted">Connect Express API to load shopkeepers.</p>
      </Card>
    </div>
  );
}

export default ShopkeepersPage;
