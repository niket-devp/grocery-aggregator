import { useMemo, useState } from 'react';
import PageHeader from '../../components/common/PageHeader';
import Card from '../../components/common/Card';
import DataTable from '../../components/common/DataTable';
import StatusBadge from '../../components/common/StatusBadge';
import Button from '../../components/common/Button';
import Modal from '../../components/common/Modal';
import Dropdown from '../../components/common/Dropdown';
import SearchBar from '../../components/common/SearchBar';
import { useAdmin } from '../../context/AdminContext';

const ORDER_STATUS_OPTIONS = [
  { label: 'Placed', value: 'placed' },
  { label: 'Accepted', value: 'accepted' },
  { label: 'Packed', value: 'packed' },
  { label: 'Rejected', value: 'rejected' },
  { label: 'Delivered', value: 'delivered' },
];

function OrderDispatchPage() {
  const { orders } = useAdmin();

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [detailOrder, setDetailOrder] = useState(null);

  const filteredOrders = useMemo(() => {
    const q = search.trim().toLowerCase();
    return orders.filter((order) => {
      const matchesQuery =
        !q ||
        order.id.toLowerCase().includes(q) ||
        order.customer.toLowerCase().includes(q) ||
        order.shopName.toLowerCase().includes(q);
      const matchesStatus = !statusFilter || order.status === statusFilter;
      return matchesQuery && matchesStatus;
    });
  }, [orders, search, statusFilter]);

  const columns = [
    { key: 'id', header: 'Order ID', sortable: true },
    { key: 'shopName', header: 'Shopkeeper', sortable: true },
    { key: 'customer', header: 'Customer' },
    { key: 'pincode', header: 'Pincode' },
    { key: 'deliveryPartner', header: 'Delivery Partner' },
    { key: 'total', header: 'Total (₹)', align: 'right' },
    {
      key: 'status',
      header: 'Status',
      render: (row) => <StatusBadge status={row.status} />,
    },
    {
      key: 'actions',
      header: 'Actions',
      align: 'right',
      render: (row) => (
        <Button size="sm" variant="secondary" onClick={() => setDetailOrder(row)}>
          View Details
        </Button>
      ),
    },
  ];

  return (
    <div className="stack-lg">
      <PageHeader
        title="Orders Overview"
        subtitle="Inspect order details and live fulfillment statuses. Order and delivery assignment are handled automatically."
      />

      <Card>
        <div className="grid grid-2">
          <div className="field">
            <span className="field-label">Search Orders</span>
            <SearchBar
              value={search}
              onChange={setSearch}
              ariaLabel="Search admin orders"
              placeholder="Search order ID, shop, or customer..."
            />
          </div>
          <Dropdown
            id="admin-order-status"
            label="Filter by Status"
            placeholder="All Orders"
            options={ORDER_STATUS_OPTIONS}
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
          />
        </div>
      </Card>

      <DataTable
        columns={columns}
        data={filteredOrders}
        ariaLabel="Admin order queue"
      />

      <Modal
        isOpen={Boolean(detailOrder)}
        onClose={() => setDetailOrder(null)}
        title={detailOrder ? `Order Details — ${detailOrder.id}` : 'Order Details'}
      >
        {detailOrder && (
          <div className="stack-md">
            <div className="row-between">
              <span>
                <strong>Customer:</strong> {detailOrder.customer}
              </span>
              <StatusBadge status={detailOrder.status} />
            </div>
            <p className="text-muted">
              {detailOrder.address} ({detailOrder.pincode})
            </p>
            <p>
              <strong>Shopkeeper:</strong> {detailOrder.shopName} •{' '}
              <strong>Delivery Partner:</strong> {detailOrder.deliveryPartner}
            </p>
            <div className="stack-sm">
              <strong>Items</strong>
              {detailOrder.items.map((item) => (
                <div key={item.name} className="row-between">
                  <span>
                    {item.name} × {item.qty}
                  </span>
                  <span>₹{item.price * item.qty}</span>
                </div>
              ))}
              <div
                className="row-between"
                style={{ paddingTop: '0.5rem', borderTop: '1px solid var(--color-border)' }}
              >
                <strong>Order Total</strong>
                <strong>₹{detailOrder.total}</strong>
              </div>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}

export default OrderDispatchPage;
