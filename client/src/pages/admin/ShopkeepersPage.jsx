import { useMemo, useState } from 'react';
import PageHeader from '../../components/common/PageHeader';
import Card from '../../components/common/Card';
import Button from '../../components/common/Button';
import DataTable from '../../components/common/DataTable';
import StatusBadge from '../../components/common/StatusBadge';
import Modal from '../../components/common/Modal';
import ConfirmDialog from '../../components/common/ConfirmDialog';
import Input from '../../components/common/Input';
import SearchBar from '../../components/common/SearchBar';
import Dropdown from '../../components/common/Dropdown';
import { useShopAccess } from '../../context/ShopAccessContext';

const STATUS_FILTER_OPTIONS = [
  { label: 'Active', value: 'active' },
  { label: 'Pending Approval', value: 'pending' },
];

function ShopkeepersPage() {
  const {
    shopRequests,
    approveShopRequest,
    removeShopRequest,
    addShopkeeperDirect,
    updateShopRequest,
  } = useShopAccess();

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');

  const [formModalOpen, setFormModalOpen] = useState(false);
  const [editingShop, setEditingShop] = useState(null);
  const [shopName, setShopName] = useState('');
  const [ownerName, setOwnerName] = useState('');
  const [city, setCity] = useState('');
  const [formError, setFormError] = useState('');

  const [deleteTarget, setDeleteTarget] = useState(null);

  const filteredShops = useMemo(() => {
    const q = search.trim().toLowerCase();
    return shopRequests.filter((item) => {
      const matchesQuery =
        !q ||
        item.name.toLowerCase().includes(q) ||
        item.owner.toLowerCase().includes(q) ||
        item.city.toLowerCase().includes(q);
      const matchesStatus = !statusFilter || item.status === statusFilter;
      return matchesQuery && matchesStatus;
    });
  }, [shopRequests, search, statusFilter]);

  const openAddModal = () => {
    setEditingShop(null);
    setShopName('');
    setOwnerName('');
    setCity('');
    setFormError('');
    setFormModalOpen(true);
  };

  const openEditModal = (shop) => {
    setEditingShop(shop);
    setShopName(shop.name);
    setOwnerName(shop.owner);
    setCity(shop.city);
    setFormError('');
    setFormModalOpen(true);
  };

  const handleSaveShop = (event) => {
    event.preventDefault();
    if (!shopName.trim() || !ownerName.trim() || !city.trim()) {
      setFormError('Shop name, owner name, and location are required.');
      return;
    }

    if (editingShop) {
      updateShopRequest(editingShop.id, {
        name: shopName.trim(),
        owner: ownerName.trim(),
        city: city.trim(),
      });
    } else {
      addShopkeeperDirect({
        name: shopName.trim(),
        owner: ownerName.trim(),
        city: city.trim(),
      });
    }

    setFormModalOpen(false);
  };

  const columns = [
    { key: 'name', header: 'Shop Name', sortable: true },
    { key: 'owner', header: 'Owner', sortable: true },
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
          <Button variant="secondary" size="sm" onClick={() => openEditModal(row)}>
            Edit
          </Button>
          <Button variant="ghost" size="sm" onClick={() => setDeleteTarget(row)}>
            Remove
          </Button>
        </div>
      ),
    },
  ];

  return (
    <div className="stack-lg">
      <PageHeader
        title="Shopkeeper Management"
        subtitle="Add, edit, remove, and approve shopkeepers to grant /shopkeeper portal access."
        actions={<Button onClick={openAddModal}>Add Shopkeeper</Button>}
      />

      <Card>
        <div className="grid grid-2">
          <div className="field">
            <span className="field-label">Search Shopkeepers</span>
            <SearchBar
              value={search}
              onChange={setSearch}
              ariaLabel="Search shopkeepers"
              placeholder="Search shop, owner, or location..."
            />
          </div>
          <Dropdown
            id="shop-status-filter"
            label="Filter by Status"
            placeholder="All Statuses"
            options={STATUS_FILTER_OPTIONS}
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
          />
        </div>
      </Card>

      <DataTable
        columns={columns}
        data={filteredShops}
        ariaLabel="Shopkeepers directory"
      />

      <Modal
        isOpen={formModalOpen}
        onClose={() => setFormModalOpen(false)}
        title={editingShop ? `Edit ${editingShop.name}` : 'Add Shopkeeper'}
      >
        <form className="stack-md" onSubmit={handleSaveShop} noValidate>
          <Input
            id="admin-shop-name"
            label="Shop Name"
            placeholder="Fresh Mart"
            value={shopName}
            onChange={(e) => setShopName(e.target.value)}
            required
          />
          <Input
            id="admin-shop-owner"
            label="Owner Name"
            placeholder="Owner full name"
            value={ownerName}
            onChange={(e) => setOwnerName(e.target.value)}
            required
          />
          <Input
            id="admin-shop-city"
            label="Location"
            placeholder="Pune (411001)"
            value={city}
            onChange={(e) => setCity(e.target.value)}
            error={formError}
            required
          />
          <div className="row-wrap" style={{ justifyContent: 'flex-end' }}>
            <Button variant="secondary" onClick={() => setFormModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit">{editingShop ? 'Update Shopkeeper' : 'Save Shopkeeper'}</Button>
          </div>
        </form>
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
