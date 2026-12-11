import PageHeader from '../../components/common/PageHeader';
import Card from '../../components/common/Card';
import Input from '../../components/common/Input';
import Button from '../../components/common/Button';
import DataTable from '../../components/common/DataTable';
import { MOCK_SHOP_REPORTS } from '../../data/mockData';

const SHOP_REPORT_COLUMNS = [
  { key: 'date', header: 'Date', sortable: true },
  { key: 'orders', header: 'Orders', align: 'right', sortable: true },
  { key: 'revenue', header: 'Revenue (₹)', align: 'right', sortable: true },
  { key: 'topItem', header: 'Top Product' },
];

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

      <DataTable
        columns={SHOP_REPORT_COLUMNS}
        data={MOCK_SHOP_REPORTS}
        ariaLabel="Shopkeeper sales reports"
      />
    </div>
  );
}

export default ShopReportsPage;
