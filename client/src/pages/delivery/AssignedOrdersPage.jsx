import PageHeader from '../../components/common/PageHeader';
import DataTable from '../../components/common/DataTable';
import StatusBadge from '../../components/common/StatusBadge';
import Button from '../../components/common/Button';
import { MOCK_DELIVERY_ORDERS } from '../../data/mockData';

const DELIVERY_COLUMNS = [
  { key: 'id', header: 'Order ID' },
  { key: 'pickupShop', header: 'Pickup Shop' },
  { key: 'customerAddress', header: 'Delivery Address' },
  { key: 'payout', header: 'Earnings (₹)', align: 'right' },
  {
    key: 'status',
    header: 'Status',
    render: (row) => <StatusBadge status={row.status} />,
  },
  {
    key: 'action',
    header: 'Action',
    align: 'right',
    render: (row) => (
      <Button size="sm">
        {row.status === 'packed' ? 'Confirm Pickup' : 'Mark Delivered'}
      </Button>
    ),
  },
];

function AssignedOrdersPage() {
  return (
    <div className="stack-lg">
      <PageHeader
        title="Assigned Orders"
        subtitle="View pickup shop and customer delivery details, confirm pickup, and update delivery status."
      />

      <DataTable
        columns={DELIVERY_COLUMNS}
        data={MOCK_DELIVERY_ORDERS}
        ariaLabel="Assigned delivery orders"
      />
    </div>
  );
}

export default AssignedOrdersPage;
