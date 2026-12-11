import PageHeader from '../../components/common/PageHeader';
import Card from '../../components/common/Card';

function StockMonitorPage() {
  return (
    <div className="stack-lg">
      <PageHeader
        title="Shop-Wise Stock Monitor"
        subtitle="Track product inventory levels across every shopkeeper and resolve low-stock warnings."
      />

      <Card
        title="Inventory Matrix"
        subtitle="Filterable table by shopkeeper, product, and stock status."
      >
        <p className="text-muted">Shop-wise inventory records will display here.</p>
      </Card>
    </div>
  );
}

export default StockMonitorPage;
