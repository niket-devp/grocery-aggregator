import { useMemo, useState } from 'react';
import PageHeader from '../../components/common/PageHeader';
import Card from '../../components/common/Card';
import DataTable from '../../components/common/DataTable';
import StatusBadge from '../../components/common/StatusBadge';
import Button from '../../components/common/Button';
import Modal from '../../components/common/Modal';
import Dropdown from '../../components/common/Dropdown';
import Input from '../../components/common/Input';
import SearchBar from '../../components/common/SearchBar';
import Notification from '../../components/common/Notification';
import { useAdmin } from '../../context/AdminContext';
import { useShopAccess } from '../../context/ShopAccessContext';

const ORDER_STATUS_OPTIONS = [
  { label: 'Placed', value: 'placed' },
  { label: 'Accepted', value: 'accepted' },
  { label: 'Packed', value: 'packed' },
  { label: 'Rejected', value: 'rejected' },
  { label: 'Delivered', value: 'delivered' },
];

function OrderDispatchPage() {
  const {
    orders,
    deliveryPartners,
    assignDeliveryPartner,
    reassignOrder,
  } = useAdmin();
  const { shopRequests } = useShopAccess();

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [detailOrder, setDetailOrder] = useState(null);
  const [assignOrder, setAssignOrder] = useState(null);
  const [selectedRider, setSelectedRider] = useState('');
  const [reassignTarget, setReassignTarget] = useState(null);
  const [selectedShop, setSelectedShop] = useState('');
  const [reassignReason, setReassignReason] = useState('');
  const [feedback, setFeedback] = useState('');

  const availableRiders = deliveryPartners.filter((dp) => dp.status === 'available');
  const activeShops = shopRequests.filter((s) => s.status === 'active');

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

  const openAssignModal = (order) => {
    setAssignOrder(order);
    setSelectedRider(availableRiders[0]?.name || '');
  };

  const openReassignModal = (order) => {
    setReassignTarget(order);
    const altShop = activeShops.find((s) => s.name !== order.shopName) || activeShops[0];
    setSelectedShop(altShop?.name || '');
    setReassignReason('');
  };

  const handleAssignRider = (event) => {
    event.preventDefault();
    if (!assignOrder || !selectedRider) return;
    assignDeliveryPartner({ orderId: assignOrder.id, partnerName: selectedRider });
    setFeedback(`Assigned ${selectedRider} to order ${assignOrder.id}.`);
    setAssignOrder(null);
  };

  const handleReassignShop = (event) => {
    event.preventDefault();
    if (!reassignTarget || !selectedShop) return;
    reassignOrder({
      orderId: reassignTarget.id,
      targetShopName: selectedShop,
      reason: reassignReason,
    });
    setFeedback(`Reassigned ${reassignTarget.id} to ${selectedShop}.`);
    setReassignTarget(null);
  };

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
        <div className="row-wrap" style={{ justifyContent: 'flex-end' }}>
          <Button size="sm" variant="secondary" onClick={() => setDetailOrder(row)}>
            View Details
          </Button>
          {(row.status === 'accepted' || row.status === 'packed') && (
            <Button size="sm" variant="outline" onClick={() => openAssignModal(row)}>
              Assign Rider
            </Button>
          )}
          {row.status !== 'delivered' && (
            <Button size="sm" variant="ghost" onClick={() => openReassignModal(row)}>
              Reassign
            </Button>
          )}
        </div>
      ),
    },
  ];

  return (
    <div className="stack-lg">
      <PageHeader
        title="Orders & Dispatch"
        subtitle="Inspect order details, assign delivery partners to accepted orders, and reassign shopkeepers."
      />

      {feedback && (
        <Notification variant="success" message={feedback} onDismiss={() => setFeedback('')} />
      )}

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
        ariaLabel="Admin order dispatch queue"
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
              <strong>Rider:</strong> {detailOrder.deliveryPartner}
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

      <Modal
        isOpen={Boolean(assignOrder)}
        onClose={() => setAssignOrder(null)}
        title={assignOrder ? `Assign Delivery Partner — ${assignOrder.id}` : 'Assign Rider'}
      >
        <form className="stack-md" onSubmit={handleAssignRider}>
          <Dropdown
            id="assign-rider-select"
            label="Available Delivery Partners"
            options={availableRiders.map((dp) => ({
              label: `${dp.name} (${dp.city} • ${dp.activeOrders} active)`,
              value: dp.name,
            }))}
            value={selectedRider}
            onChange={(e) => setSelectedRider(e.target.value)}
          />
          <div className="row-wrap" style={{ justifyContent: 'flex-end' }}>
            <Button variant="secondary" onClick={() => setAssignOrder(null)}>
              Cancel
            </Button>
            <Button type="submit">Confirm Assignment</Button>
          </div>
        </form>
      </Modal>

      <Modal
        isOpen={Boolean(reassignTarget)}
        onClose={() => setReassignTarget(null)}
        title={reassignTarget ? `Reassign Order ${reassignTarget.id}` : 'Reassign Order'}
      >
        <form className="stack-md" onSubmit={handleReassignShop}>
          <Dropdown
            id="reassign-shop-select"
            label="Target Shopkeeper"
            options={activeShops.map((shop) => ({ label: shop.name, value: shop.name }))}
            value={selectedShop}
            onChange={(e) => setSelectedShop(e.target.value)}
          />
          <Input
            id="reassign-reason"
            label="Reassignment Reason"
            placeholder="Original shop rejected / out of stock"
            value={reassignReason}
            onChange={(e) => setReassignReason(e.target.value)}
          />
          <div className="row-wrap" style={{ justifyContent: 'flex-end' }}>
            <Button variant="secondary" onClick={() => setReassignTarget(null)}>
              Cancel
            </Button>
            <Button type="submit">Confirm Reassignment</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

export default OrderDispatchPage;
