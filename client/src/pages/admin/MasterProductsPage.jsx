import PageHeader from '../../components/common/PageHeader';
import Card from '../../components/common/Card';
import Button from '../../components/common/Button';

function MasterProductsPage() {
  return (
    <div className="stack-lg">
      <PageHeader
        title="Master Product Catalog"
        subtitle="Add, update, and remove common products, and review shopkeeper permission requests."
        actions={<Button>Add Product</Button>}
      />

      <div className="grid grid-2">
        <Card
          title="Common Product List"
          subtitle="Central catalog items available for shopkeepers to accept."
        >
          <p className="text-muted">No products loaded yet.</p>
        </Card>
        <Card
          title="Selling Permission Requests"
          subtitle="Pending requests from shopkeepers wanting to sell restricted/new items."
        >
          <p className="text-muted">No pending requests.</p>
        </Card>
      </div>
    </div>
  );
}

export default MasterProductsPage;
