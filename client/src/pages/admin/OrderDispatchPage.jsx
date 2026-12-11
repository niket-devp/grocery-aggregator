import { useState } from 'react';
import PageHeader from '../../components/common/PageHeader';
import DataTable from '../../components/common/DataTable';
import StatusBadge from '../../components/common/StatusBadge';
import Button from '../../components/common/Button';
import Modal from '../../components/common/Modal';
import Dropdown from '../../components/common/Dropdown';
import { MOCK_ADMIN_DISPATCH_ORDERS } from '../../data/mockData';

const RIDER_OPTIONS = [
  { label: 'Rohan Verma', value: 'rohan' },
  { label: 'Amit Pawar', value: 'amit' },
];

function OrderDispatchPage() {
  const [selectedOrder, setSelectedOrder] = useState(null);

  const columns = [
    { key: 'id', header: 'Order ID', sortable: true },
    { key: 'shopName', header: 'Shopkeeper' },
    { key: 'customer', header: 'Customer' },
    { key: 'pincode', header: 'Pincode' },
    { key: 'rider', header: 'Delivery Partner' },
    {
      key: 'status',
      header: 'Status',
      render: (row) => <StatusBadge status={row.status} />,
    },
    {
      key: 'actions',
      header: 'Dispatch',
      align: 'right',
      render: (row) => (
        <Button size="sm" variant="outline" onClick={() => setSelectedOrder(row)}>
          {row.status === 'rejected' ? 'Reassign Shop' : 'Assign Rider'}
        </Button>
      ),
    },
  ];

  return (
    <div className="stack-lg">
      <PageHeader
        title="Orders & Dispatch"
        subtitle="Assign delivery partners and reassign orders between shopkeepers or riders when required."
      />

      <DataTable
        columns={columns}
        data={MOCK_ADMIN_DISPATCH_ORDERS}
        ariaLabel="Admin order dispatch queue"
      />

      <Modal
        isOpen={Boolean(selectedOrder)}
        onClose={() => setSelectedOrder(null)}
        title={selectedOrder ? `Manage ${selectedOrder.id}` : 'Manage Order'}
        footer={
          <>
            <Button variant="secondary" onClick={() => setSelectedOrder(null)}>
              Cancel
            </Button>
            <Button onClick={() => setSelectedOrder(null)}>Confirm Assignment</Button>
          </>
        }
      >
        <div className="stack-md">
          <Dropdown label="Assign Delivery Partner" options={RIDER_OPTIONS} />
        </div>
      </Modal>
    </div>
  );
}

export default OrderDispatchPage;
