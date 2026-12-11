import { useState } from 'react';
import PageHeader from '../../components/common/PageHeader';
import Button from '../../components/common/Button';
import DataTable from '../../components/common/DataTable';
import StatusBadge from '../../components/common/StatusBadge';
import Modal from '../../components/common/Modal';
import ConfirmDialog from '../../components/common/ConfirmDialog';
import Input from '../../components/common/Input';
import { MOCK_SHOPKEEPERS } from '../../data/mockData';

function ShopkeepersPage() {
  const [shopkeepers, setShopkeepers] = useState(MOCK_SHOPKEEPERS);
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);

  const columns = [
    { key: 'name', header: 'Shop Name', sortable: true },
    { key: 'owner', header: 'Owner' },
    { key: 'city', header: 'City' },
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
        <Button variant="ghost" size="sm" onClick={() => setDeleteTarget(row)}>
          Remove
        </Button>
      ),
    },
  ];

  return (
    <div className="stack-lg">
      <PageHeader
        title="Shopkeeper Management"
        subtitle="Add, update, remove, and verify registered shopkeepers and their KYC documents."
        actions={<Button onClick={() => setIsAddOpen(true)}>Add Shopkeeper</Button>}
      />

      <DataTable
        columns={columns}
        data={shopkeepers}
        ariaLabel="Shopkeepers directory"
      />

      <Modal
        isOpen={isAddOpen}
        onClose={() => setIsAddOpen(false)}
        title="Add Shopkeeper"
        footer={
          <>
            <Button variant="secondary" onClick={() => setIsAddOpen(false)}>
              Cancel
            </Button>
            <Button onClick={() => setIsAddOpen(false)}>Save</Button>
          </>
        }
      >
        <div className="stack-md">
          <Input label="Shop Name" placeholder="Fresh Mart" />
          <Input label="Owner Name" placeholder="Owner full name" />
        </div>
      </Modal>

      <ConfirmDialog
        isOpen={Boolean(deleteTarget)}
        title="Remove Shopkeeper"
        message={
          deleteTarget
            ? `Are you sure you want to remove ${deleteTarget.name}?`
            : ''
        }
        confirmLabel="Remove"
        onCancel={() => setDeleteTarget(null)}
        onConfirm={() => {
          setShopkeepers((prev) => prev.filter((item) => item.id !== deleteTarget.id));
          setDeleteTarget(null);
        }}
      />
    </div>
  );
}

export default ShopkeepersPage;
