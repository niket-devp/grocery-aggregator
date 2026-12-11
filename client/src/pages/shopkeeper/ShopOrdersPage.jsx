import PageHeader from '../../components/common/PageHeader';
import DataTable from '../../components/common/DataTable';
import StatusBadge from '../../components/common/StatusBadge';
import Button from '../../components/common/Button';
import { MOCK_SHOP_ORDERS } from '../../data/mockData';

const ORDER_COLUMNS = [
  { key: 'id', header: 'Order ID', sortable: true },
  { key: 'customer', header: 'Customer' },
  { key: 'items', header: 'Items', align: 'center' },
  { key: 'total', header: 'Total (₹)', align: 'right' },
  {
    key: 'status',
    header: 'Status',
    render: (row) => <StatusBadge status={row.status} />,
  },
  {
    key: 'actions',
    header: 'Update',
    align: 'right',
    render: (row) => (
      <Button size="sm" variant="outline">
        {row.status === 'placed' ? 'Accept' : 'Mark Packed'}
      </Button>
    ),
  },
];

function ShopOrdersPage() {
  return (
    <div className="stack-lg">
      <PageHeader
        title="Shop Orders"
        subtitle="Accept or reject incoming orders, pack accepted orders, and update order status."
      />

      <DataTable
        columns={ORDER_COLUMNS}
        data={MOCK_SHOP_ORDERS}
        ariaLabel="Shop order queue"
      />
    </div>
  );
}

export default ShopOrdersPage;
