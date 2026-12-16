'use client';

import Link from 'next/link';
import PageHeader from '../../components/common/PageHeader';
import DataTable from '../../components/common/DataTable';
import StatusBadge from '../../components/common/StatusBadge';
import Button from '../../components/common/Button';
import { useCustomer } from '../../context/CustomerContext';

function OrdersPage() {
  const { orders } = useCustomer();

  const tableRows = orders.map((order) => ({
    ...order,
    itemsSummary: order.items.map((item) => `${item.name} (${item.quantity})`).join(', '),
  }));

  const columns = [
    { key: 'id', header: 'Order ID', sortable: true },
    { key: 'date', header: 'Date', sortable: true },
    { key: 'shopName', header: 'Shop' },
    { key: 'deliveryPartner', header: 'Delivery Partner' },
    { key: 'itemsSummary', header: 'Items' },
    { key: 'total', header: 'Total (₹)', align: 'right' },
    {
      key: 'status',
      header: 'Status',
      render: (row) => <StatusBadge status={row.status} />,
    },
    {
      key: 'actions',
      header: 'Details',
      align: 'right',
      render: (row) => (
        <Link href={`/orders/${row.id}`}>
          <Button size="sm" variant="outline">
            View Details
          </Button>
        </Link>
      ),
    },
  ];

  return (
    <div className="stack-lg">
      <PageHeader
        title="My Orders"
        subtitle="Track per-shop order status, delivery partners, returns/replacements, and product ratings."
      />

      <DataTable
        columns={columns}
        data={tableRows}
        ariaLabel="Customer order history"
      />
    </div>
  );
}

export default OrdersPage;
