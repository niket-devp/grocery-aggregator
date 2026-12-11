import PageHeader from '../../components/common/PageHeader';
import Card from '../../components/common/Card';

function InventoryPricingPage() {
  return (
    <div className="stack-lg">
      <PageHeader
        title="Inventory & Pricing"
        subtitle="Update selling price, discount percentage, and available stock for your accepted products."
      />

      <Card
        title="My Store Products"
        subtitle="Inline controls for Price, Discount (%), Stock Quantity, and Low-Stock Status."
      >
        <p className="text-muted">Accepted shop products will appear here.</p>
      </Card>
    </div>
  );
}

export default InventoryPricingPage;
