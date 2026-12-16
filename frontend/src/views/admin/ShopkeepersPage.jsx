'use client';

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
import Notification from '../../components/common/Notification';
import { useShopAccess } from '../../context/ShopAccessContext';

const STATUS_FILTER_OPTIONS = [
  { label: 'Active', value: 'active' },
  { label: 'Inactive', value: 'inactive' },
  { label: 'Pending Approval', value: 'pending' },
];

const STORE_STATE_OPTIONS = [
  { label: 'Active', value: 'active' },
  { label: 'Inactive', value: 'inactive' },
  { label: 'Pending', value: 'pending' },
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
  const [feedback, setFeedback] = useState('');

  const [formModalOpen, setFormModalOpen] = useState(false);
  const [editingShop, setEditingShop] = useState(null);
  const [shopName, setShopName] = useState('');
  const [ownerName, setOwnerName] = useState('');
  const [shopEmail, setShopEmail] = useState('');
  const [city, setCity] = useState('');
  const [shopStatus, setShopStatus] = useState('active');
  const [formError, setFormError] = useState('');

  const [detailTarget, setDetailTarget] = useState(null);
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
    setShopEmail('');
    setCity('');
    setShopStatus('active');
    setFormError('');
    setFormModalOpen(true);
  };

  const openEditModal = (shop) => {
    setEditingShop(shop);
    setShopName(shop.name);
    setOwnerName(shop.owner);
    setShopEmail(shop.email || '');
    setCity(shop.city);
    setShopStatus(shop.status || 'active');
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
        email: shopEmail.trim().toLowerCase(),
        city: city.trim(),
        status: shopStatus,
      });
      setFeedback(`Updated ${shopName.trim()} (${shopStatus}).`);
    } else {
      addShopkeeperDirect({
        name: shopName.trim(),
        owner: ownerName.trim(),
        email: shopEmail.trim(),
        city: city.trim(),
      });
      setFeedback(`Added ${shopName.trim()}.`);
    }

    setFormModalOpen(false);
  };

  const handleStateChange = (shop, nextState) => {
    updateShopRequest(shop.id, { status: nextState });
    setFeedback(`Updated ${shop.name} store state to ${nextState}.`);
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
      key: 'stateControl',
      header: 'Store State',
      render: (row) => (
        <select
          className="field-input"
          style={{ width: 'auto', minWidth: '115px', padding: '0.3rem 0.5rem' }}
          aria-label={`Store state for ${row.name}`}
          value={row.status}
          onChange={(e) => handleStateChange(row, e.target.value)}
        >
          {STORE_STATE_OPTIONS.map((opt) => (
            <option key={opt.value} value={opt.value}>
              {opt.label}
            </option>
          ))}
        </select>
      ),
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
              onClick={() => {
                approveShopRequest(row.id);
                setFeedback(`Approved ${row.name} (active).`);
              }}
            >
              Approve
            </Button>
          )}
          <Button variant="secondary" size="sm" onClick={() => setDetailTarget(row)}>
            View
          </Button>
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
        subtitle="Add, edit, remove, and update store states (active, inactive, pending) for shopkeepers."
        actions={<Button onClick={openAddModal}>Add Shopkeeper</Button>}
      />

      {feedback && (
        <Notification variant="success" message={feedback} onDismiss={() => setFeedback('')} />
      )}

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
            id="admin-shop-email"
            label="Shopkeeper Email"
            type="email"
            placeholder="owner@shop.in"
            value={shopEmail}
            onChange={(e) => setShopEmail(e.target.value)}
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
          {editingShop && (
            <Dropdown
              id="admin-shop-state"
              label="Store State"
              options={STORE_STATE_OPTIONS}
              value={shopStatus}
              onChange={(e) => setShopStatus(e.target.value)}
            />
          )}
          <div className="row-wrap" style={{ justifyContent: 'flex-end' }}>
            <Button variant="secondary" onClick={() => setFormModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit">{editingShop ? 'Update Shopkeeper' : 'Save Shopkeeper'}</Button>
          </div>
        </form>
      </Modal>

      <Modal
        isOpen={Boolean(detailTarget)}
        onClose={() => setDetailTarget(null)}
        title={detailTarget ? `Shop Details — ${detailTarget.name}` : 'Shop Details'}
      >
        {detailTarget && (
          <div className="stack-sm">
            <div className="row-between">
              <span className="text-muted">Owner</span>
              <strong>{detailTarget.owner}</strong>
            </div>
            <div className="row-between">
              <span className="text-muted">Email</span>
              <span>{detailTarget.email || '—'}</span>
            </div>
            <div className="row-between">
              <span className="text-muted">Phone</span>
              <span>{detailTarget.phone || '—'}</span>
            </div>
            <div className="row-between">
              <span className="text-muted">GST Number</span>
              <span>{detailTarget.gstNumber || '—'}</span>
            </div>
            <div className="row-between">
              <span className="text-muted">License No.</span>
              <span>{detailTarget.licenseNumber || '—'}</span>
            </div>
            <div className="row-between">
              <span className="text-muted">Address</span>
              <span>
                {detailTarget.address ? `${detailTarget.address}, ` : ''}
                {detailTarget.city}
              </span>
            </div>
            <div className="row-between">
              <span className="text-muted">Photo / Document</span>
              <span>
                {detailTarget.photoName || '—'} / {detailTarget.documentName || '—'}
              </span>
            </div>
          </div>
        )}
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
