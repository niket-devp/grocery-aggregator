import PageHeader from '../../components/common/PageHeader';
import Card from '../../components/common/Card';
import Input from '../../components/common/Input';
import Button from '../../components/common/Button';
import DataTable from '../../components/common/DataTable';
import { MOCK_SALES_REPORTS } from '../../data/mockData';

const REPORT_COLUMNS = [
  { key: 'shopName', header: 'Shopkeeper', sortable: true },
  { key: 'ordersCount', header: 'Orders', align: 'right', sortable: true },
  { key: 'grossSales', header: 'Gross Sales (₹)', align: 'right', sortable: true },
  { key: 'platformMargin', header: 'Platform Margin (₹)', align: 'right' },
  { key: 'shopkeeperNet', header: 'Shopkeeper Payout (₹)', align: 'right' },
];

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

      <DataTable
        columns={REPORT_COLUMNS}
        data={MOCK_SALES_REPORTS}
        ariaLabel="Shopkeeper sales report"
      />
    </div>
  );
}

export default SalesReportsPage;
