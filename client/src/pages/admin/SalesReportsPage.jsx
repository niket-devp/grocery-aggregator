import PageHeader from '../../components/common/PageHeader';
import Card from '../../components/common/Card';
import Input from '../../components/common/Input';
import Button from '../../components/common/Button';

function SalesReportsPage() {
  return (
    <div className="stack-lg">
      <PageHeader
        title="Shopkeeper Sales Reports"
        subtitle="Analyze shopkeeper revenue, order volume, and margin breakdowns with date filters."
      />

      <Card title="Date Range Filter">
        <div className="grid grid-3">
          <Input id="report-from" label="From Date" type="date" />
          <Input id="report-to" label="To Date" type="date" />
          <div className="field" style={{ justifyContent: 'flex-end' }}>
            <Button>Apply Filter</Button>
          </div>
        </div>
      </Card>

      <Card title="Shop-Wise Breakdown">
        <p className="text-muted">Filtered shopkeeper sales metrics will render here.</p>
      </Card>
    </div>
  );
}

export default SalesReportsPage;
