import { useState } from 'react';
import PageHeader from '../../components/common/PageHeader';
import Card from '../../components/common/Card';
import DataTable from '../../components/common/DataTable';
import StatusBadge from '../../components/common/StatusBadge';
import Dropdown from '../../components/common/Dropdown';
import Button from '../../components/common/Button';
import Notification from '../../components/common/Notification';
import { useAdmin } from '../../context/AdminContext';

function DeliveryAssignmentPage() {
  const { orders, deliveryPartners, assignDeliveryPartner } = useAdmin();

  const assignableOrders = orders.filter(
    (o) => o.status === 'accepted' || o.status === 'packed'
  );
  const availableRiders = deliveryPartners.filter((dp) => dp.status === 'available');

  const [selectedOrderId, setSelectedOrderId] = useState(assignableOrders[0]?.id || '');
  const [selectedPartner, setSelectedPartner] = useState(availableRiders[0]?.name || '');
  const [feedback, setFeedback] = useState('');

  const handleAssign = (event) => {
    event.preventDefault();
    if (!selectedOrderId || !selectedPartner) return;
    assignDeliveryPartner({ orderId: selectedOrderId, partnerName: selectedPartner });
    setFeedback(`Assigned ${selectedPartner} to ${selectedOrderId}.`);
  };

  const orderColumns = [
    { key: 'id', header: 'Order ID', sortable: true },
    { key: 'shopName', header: 'Pickup Shop' },
    { key: 'pincode', header: 'Pincode' },
    { key: 'deliveryPartner', header: 'Assigned Rider' },
    {
      key: 'status',
      header: 'Status',
      render: (row) => <StatusBadge status={row.status} />,
    },
  ];

  const riderColumns = [
    { key: 'name', header: 'Delivery Partner' },
    { key: 'city', header: 'Area' },
    { key: 'vehicle', header: 'Vehicle' },
    { key: 'activeOrders', header: 'Active Load', align: 'right' },
    {
      key: 'status',
      header: 'Availability',
      render: (row) => <StatusBadge status={row.status} />,
    },
  ];

  return (
    <div className="stack-lg">
      <PageHeader
        title="Delivery Partner Assignment"
        subtitle="Assign available delivery partners to accepted and packed orders."
      />

      {feedback && (
        <Notification variant="success" message={feedback} onDismiss={() => setFeedback('')} />
      )}

      <Card title="Assign Rider to Accepted Order">
        <form className="grid grid-3" onSubmit={handleAssign}>
          <Dropdown
            id="da-order-id"
            label="Accepted / Packed Order"
            options={assignableOrders.map((o) => ({
              label: `${o.id} — ${o.shopName} (${o.status})`,
              value: o.id,
            }))}
            value={selectedOrderId}
            onChange={(e) => setSelectedOrderId(e.target.value)}
          />
          <Dropdown
            id="da-partner"
            label="Delivery Partner"
            options={availableRiders.map((dp) => ({
              label: `${dp.name} (${dp.city})`,
              value: dp.name,
            }))}
            value={selectedPartner}
            onChange={(e) => setSelectedPartner(e.target.value)}
          />
          <div className="field" style={{ justifyContent: 'flex-end' }}>
            <Button type="submit">Assign Partner</Button>
          </div>
        </form>
      </Card>

      <div className="grid grid-2">
        <Card title="Orders Ready for Rider">
          <DataTable
            columns={orderColumns}
            data={assignableOrders}
            ariaLabel="Assignable orders table"
          />
        </Card>
        <Card title="Delivery Fleet Status">
          <DataTable
            columns={riderColumns}
            data={deliveryPartners}
            ariaLabel="Delivery partners table"
          />
        </Card>
      </div>
    </div>
  );
}

export default DeliveryAssignmentPage;
