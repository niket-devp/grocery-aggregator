import { useState } from 'react';
import PageHeader from '../../components/common/PageHeader';
import Button from '../../components/common/Button';
import DataTable from '../../components/common/DataTable';
import StatusBadge from '../../components/common/StatusBadge';
import Modal from '../../components/common/Modal';
import ConfirmDialog from '../../components/common/ConfirmDialog';
import Input from '../../components/common/Input';
import { useShopAccess } from '../../context/ShopAccessContext';

function ShopkeepersPage() {
  const {
    shopRequests,
    approveShopRequest,
    removeShopRequest,
    addShopkeeperDirect,
  } = useShopAccess();

  const [isAddOpen, setIsAddOpen] = useState(false);
  const [newShopName, setNewShopName] = useState('');
  const [newOwner, setNewOwner] = useState('');
  const [newCity, setNewCity] = useState('');
  const [deleteTarget, setDeleteTarget] = useState(null);

  const columns = [
    { key: 'name', header: 'Shop Name', sortable: true },
    { key: 'owner', header: 'Owner' },
    { key: 'city', header: 'Location' },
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
          {row.status === 'pending' && (
            <Button
              variant="outline"
              size="sm"
              onClick={() => approveShopRequest(row.id)}
            >
              Approve
            </Button>
          )}
          <Button variant="ghost" size="sm" onClick={() => setDeleteTarget(row)}>
            Remove
          </Button>
        </div>
      ),
    },
  ];

  const handleAddShop = () => {
    if (!newShopName.trim() || !newOwner.trim()) return;
    addShopkeeperDirect({
      name: newShopName.trim(),
      owner: newOwner.trim(),
      city: newCity.trim() || 'Pune (411001)',
    });
    setNewShopName('');
    setNewOwner('');
    setNewCity('');
    setIsAddOpen(false);
  };

  return (
    <div className="stack-lg">
      <PageHeader
        title="Shopkeeper Management"
        subtitle="Approve pending shop registration requests to grant /shopkeeper access, or manage existing shops."
        actions={<Button onClick={() => setIsAddOpen(true)}>Add Shopkeeper</Button>}
      />

      <DataTable
        columns={columns}
        data={shopRequests}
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
            <Button onClick={handleAddShop}>Save</Button>
          </>
        }
      >
        <div className="stack-md">
          <Input
            label="Shop Name"
            placeholder="Fresh Mart"
            value={newShopName}
            onChange={(e) => setNewShopName(e.target.value)}
          />
          <Input
            label="Owner Name"
            placeholder="Owner full name"
            value={newOwner}
            onChange={(e) => setNewOwner(e.target.value)}
          />
          <Input
            label="Location"
            placeholder="Pune (411001)"
            value={newCity}
            onChange={(e) => setNewCity(e.target.value)}
          />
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
          removeShopRequest(deleteTarget.id);
          setDeleteTarget(null);
        }}
      />
    </div>
  );
}

export default ShopkeepersPage;
