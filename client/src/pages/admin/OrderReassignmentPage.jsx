import { useState } from 'react';
import PageHeader from '../../components/common/PageHeader';
import Card from '../../components/common/Card';
import DataTable from '../../components/common/DataTable';
import StatusBadge from '../../components/common/StatusBadge';
import Dropdown from '../../components/common/Dropdown';
import Input from '../../components/common/Input';
import Button from '../../components/common/Button';
import Notification from '../../components/common/Notification';
import { useAdmin } from '../../context/AdminContext';
import { useShopAccess } from '../../context/ShopAccessContext';

function OrderReassignmentPage() {
  const { orders, reassignOrder } = useAdmin();
  const { shopRequests } = useShopAccess();

  const reassignableOrders = orders.filter((o) => o.status !== 'delivered');
  const activeShops = shopRequests.filter((s) => s.status === 'active');

  const [orderId, setOrderId] = useState(reassignableOrders[0]?.id || '');
  const [targetShopName, setTargetShopName] = useState(activeShops[0]?.name || '');
  const [reason, setReason] = useState('');
  const [feedback, setFeedback] = useState('');

  const handleSubmit = (event) => {
    event.preventDefault();
    if (!orderId || !targetShopName) return;
    reassignOrder({ orderId, targetShopName, reason });
    setFeedback(`Order ${orderId} reassigned to ${targetShopName}.`);
    setReason('');
  };

  const columns = [
    { key: 'id', header: 'Order ID', sortable: true },
    { key: 'shopName', header: 'Current Shopkeeper' },
    { key: 'customer', header: 'Customer' },
    {
      key: 'status',
      header: 'Status',
      render: (row) => <StatusBadge status={row.status} />,
    },
    {
      key: 'history',
      header: 'Reassignments',
      render: (row) => `${row.reassignmentHistory?.length || 0}`,
    },
  ];

  return (
    <div className="stack-lg">
      <PageHeader
        title="Order Reassignment"
        subtitle="Move rejected or delayed orders to another active shopkeeper."
      />

      {feedback && (
        <Notification variant="success" message={feedback} onDismiss={() => setFeedback('')} />
      )}

      <Card title="Reassign Order to Another Shop">
        <form className="grid grid-3" onSubmit={handleSubmit}>
          <Dropdown
            id="re-order-id"
            label="Select Order"
            options={reassignableOrders.map((o) => ({
              label: `${o.id} (${o.shopName} • ${o.status})`,
              value: o.id,
            }))}
            value={orderId}
            onChange={(e) => setOrderId(e.target.value)}
          />
          <Dropdown
            id="re-target-shop"
            label="New Shopkeeper"
            options={activeShops.map((s) => ({ label: s.name, value: s.name }))}
            value={targetShopName}
            onChange={(e) => setTargetShopName(e.target.value)}
          />
          <Input
            id="re-reason"
            label="Reason"
            placeholder="Stock unavailable at current shop"
            value={reason}
            onChange={(e) => setReason(e.target.value)}
          />
          <div>
            <Button type="submit">Reassign Order</Button>
          </div>
        </form>
      </Card>

      <DataTable
        columns={columns}
        data={reassignableOrders}
        ariaLabel="Reassignable orders table"
      />
    </div>
  );
}

export default OrderReassignmentPage;
