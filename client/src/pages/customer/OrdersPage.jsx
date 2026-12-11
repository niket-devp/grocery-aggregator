import { useState } from 'react';
import PageHeader from '../../components/common/PageHeader';
import DataTable from '../../components/common/DataTable';
import StatusBadge from '../../components/common/StatusBadge';
import Button from '../../components/common/Button';
import Modal from '../../components/common/Modal';
import Dropdown from '../../components/common/Dropdown';
import Input from '../../components/common/Input';
import { MOCK_CUSTOMER_ORDERS } from '../../data/mockData';

const RATING_OPTIONS = [
  { label: '5 ★ — Excellent', value: '5' },
  { label: '4 ★ — Good', value: '4' },
  { label: '3 ★ — Average', value: '3' },
  { label: '2 ★ — Poor', value: '2' },
  { label: '1 ★ — Very Poor', value: '1' },
];

function OrdersPage() {
  const [ratingOrder, setRatingOrder] = useState(null);

  const columns = [
    { key: 'id', header: 'Order ID', sortable: true },
    { key: 'date', header: 'Date', sortable: true },
    { key: 'shopName', header: 'Shop' },
    { key: 'itemsSummary', header: 'Items' },
    { key: 'total', header: 'Total (₹)', align: 'right' },
    {
      key: 'status',
      header: 'Status',
      render: (row) => <StatusBadge status={row.status} />,
    },
    {
      key: 'actions',
      header: 'Action',
      align: 'right',
      render: (row) =>
        row.canRate ? (
          <Button size="sm" variant="outline" onClick={() => setRatingOrder(row)}>
            Rate Product
          </Button>
        ) : (
          <span className="text-muted">Rider: {row.deliveryPartner}</span>
        ),
    },
  ];

  return (
    <div className="stack-lg">
      <PageHeader
        title="My Orders"
        subtitle="View recent orders, inspect item details, track live status, and rate delivered products."
      />

      <DataTable
        columns={columns}
        data={MOCK_CUSTOMER_ORDERS}
        ariaLabel="Customer order history"
      />

      <Modal
        isOpen={Boolean(ratingOrder)}
        onClose={() => setRatingOrder(null)}
        title={ratingOrder ? `Rate Order ${ratingOrder.id}` : 'Rate Order'}
        footer={
          <>
            <Button variant="secondary" onClick={() => setRatingOrder(null)}>
              Cancel
            </Button>
            <Button onClick={() => setRatingOrder(null)}>Submit Rating</Button>
          </>
        }
      >
        <div className="stack-md">
          <Dropdown label="Rating" options={RATING_OPTIONS} defaultValue="5" />
          <Input label="Review Note" placeholder="Fresh quality and fast delivery!" />
        </div>
      </Modal>
    </div>
  );
}

export default OrdersPage;
