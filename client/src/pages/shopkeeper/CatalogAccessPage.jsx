import PageHeader from '../../components/common/PageHeader';
import Card from '../../components/common/Card';
import Button from '../../components/common/Button';

function CatalogAccessPage() {
  return (
    <div className="stack-lg">
      <PageHeader
        title="Common Product Catalog"
        subtitle="Accept products from Admin's common list or request permission to sell restricted items."
        actions={<Button variant="outline">Request Selling Permission</Button>}
      />

      <Card
        title="Available Master Products"
        subtitle="Accepting a product adds it to your shop inventory so you can set pricing and stock."
      >
        <p className="text-muted">Admin catalog items will list here.</p>
      </Card>
    </div>
  );
}

export default CatalogAccessPage;
