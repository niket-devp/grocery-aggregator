import PageHeader from '../../components/common/PageHeader';
import Card from '../../components/common/Card';
import Input from '../../components/common/Input';
import Button from '../../components/common/Button';

function ShopReportsPage() {
  return (
    <div className="stack-lg">
      <PageHeader
        title="Sales & Order Reports"
        subtitle="Track completed orders, revenue, and top-selling products for your shop."
      />

      <Card title="Filter by Date">
        <div className="grid grid-3">
          <Input id="shop-report-from" label="From" type="date" />
          <Input id="shop-report-to" label="To" type="date" />
          <div className="field" style={{ justifyContent: 'flex-end' }}>
            <Button>View Report</Button>
          </div>
        </div>
      </Card>
    </div>
  );
}

export default ShopReportsPage;
