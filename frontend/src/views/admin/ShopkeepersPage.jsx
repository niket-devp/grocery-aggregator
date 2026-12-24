'use client';

import { useEffect, useMemo, useState } from 'react';
import { getAccessToken } from '../../apiService/apiClient';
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
    adminShopsLoading,
    refreshAdminShopkeepers,
    approveShopRequest,
    removeShopRequest,
    addShopkeeperDirect,
    updateShopRequest,
  } = useShopAccess();

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [feedback, setFeedback] = useState(null);

  const [formModalOpen, setFormModalOpen] = useState(false);
  const [editingShop, setEditingShop] = useState(null);
  const [shopName, setShopName] = useState('');
  const [ownerName, setOwnerName] = useState('');
  const [shopEmail, setShopEmail] = useState('');
  const [shopPhone, setShopPhone] = useState('');
  const [shopAddress, setShopAddress] = useState('');
  const [city, setCity] = useState('');
  const [pincode, setPincode] = useState('');
  const [gstNumber, setGstNumber] = useState('');
  const [shopStatus, setShopStatus] = useState('active');
  const [formError, setFormError] = useState('');

  const [detailTarget, setDetailTarget] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);

  useEffect(() => {
    if (getAccessToken('admin')) {
      refreshAdminShopkeepers();
    }
  }, [refreshAdminShopkeepers]);

  const filteredShops = useMemo(() => {
    const q = search.trim().toLowerCase();
    return shopRequests.filter((item) => {
      const matchesQuery =
        !q ||
        item.name.toLowerCase().includes(q) ||
        item.owner.toLowerCase().includes(q) ||
        (item.city || '').toLowerCase().includes(q) ||
        (item.pincode || '').includes(q);
      const matchesStatus = !statusFilter || item.status === statusFilter;
      return matchesQuery && matchesStatus;
    });
  }, [shopRequests, search, statusFilter]);

  const openAddModal = () => {
    setEditingShop(null);
    setShopName('');
    setOwnerName('');
    setShopEmail('');
    setShopPhone('');
    setShopAddress('');
    setCity('');
    setPincode('');
    setGstNumber('');
    setShopStatus('active');
    setFormError('');
    setFormModalOpen(true);
  };

  const openEditModal = (shop) => {
    setEditingShop(shop);
    setShopName(shop.name || '');
    setOwnerName(shop.owner || '');
    setShopEmail(shop.email || '');
    setShopPhone(shop.phone || '');
    setShopAddress(shop.address || '');
    setCity(shop.city || '');
    setPincode(shop.pincode || '');
    setGstNumber(shop.gstNumber || '');
    setShopStatus(shop.status || 'active');
    setFormError('');
    setFormModalOpen(true);
  };

  const handleSaveShop = async (event) => {
    event.preventDefault();
    if (!shopName.trim() || !ownerName.trim() || !city.trim()) {
      setFormError('Shop name, owner name, and location are required.');
      return;
    }

    const isBackendMode = Boolean(getAccessToken('admin'));
    if (isBackendMode && !editingShop) {
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(shopEmail.trim())) {
        setFormError('Valid shopkeeper email is required.');
        return;
      }
      if (!/^\d{10}$/.test(shopPhone.replace(/\D/g, ''))) {
        setFormError('Enter a valid 10-digit contact number.');
        return;
      }
      if (!shopAddress.trim() || !/^\d{6}$/.test(pincode.trim())) {
        setFormError('Shop address and a valid 6-digit pincode are required.');
        return;
      }
    }

    if (editingShop) {
      const res = await updateShopRequest(editingShop.id, {
        name: shopName.trim(),
        owner: ownerName.trim(),
        email: shopEmail.trim().toLowerCase(),
        phone: shopPhone.trim(),
        address: shopAddress.trim(),
        city: city.trim(),
        pincode: pincode.trim(),
        gstNumber: gstNumber.trim().toUpperCase(),
        status: shopStatus,
      });
      if (res?.ok === false) {
        setFormError(res.error || 'Could not update shopkeeper.');
        return;
      }
      setFeedback({
        variant: 'success',
        text: `Updated ${shopName.trim()} (${shopStatus}).`,
      });
    } else {
      const res = await addShopkeeperDirect({
        name: shopName.trim(),
        owner: ownerName.trim(),
        email: shopEmail.trim(),
        phone: shopPhone.replace(/\D/g, '').slice(-10),
        address: shopAddress.trim() || city.trim(),
        city: city.trim(),
        pincode: pincode.trim(),
        gstNumber: gstNumber.trim().toUpperCase(),
      });
      if (res?.ok === false) {
        setFormError(res.error || 'Could not add shopkeeper.');
        return;
      }
      const credNote = res?.tempPassword
        ? ` Account created with temp password: ${res.tempPassword}`
        : '';
      setFeedback({
        variant: 'success',
        text: `Added ${shopName.trim()}.${credNote}`,
      });
    }

    setFormModalOpen(false);
  };

  const handleStateChange = async (shop, nextState) => {
    const res = await updateShopRequest(shop.id, { status: nextState });
    if (res?.ok === false) {
      setFeedback({ variant: 'danger', text: res.error || 'Failed to update store state.' });
      return;
    }
    setFeedback({
      variant: 'success',
      text: `Updated ${shop.name} store state to ${nextState}.`,
    });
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
              onClick={async () => {
                const res = await approveShopRequest(row.id);
                if (res?.ok === false) {
                  setFeedback({ variant: 'danger', text: res.error || 'Could not approve shopkeeper.' });
                  return;
                }
                setFeedback({ variant: 'success', text: `Approved ${row.name} (active).` });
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
        <Notification
          variant={feedback.variant}
          message={feedback.text}
          onDismiss={() => setFeedback(null)}
        />
      )}

      {adminShopsLoading && (
        <p className="text-muted" role="status">
          Loading shopkeepers...
        </p>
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
          <div className="grid grid-2">
            <Input
              id="admin-shop-phone"
              label="Contact Number"
              type="tel"
              maxLength={10}
              placeholder="9876543210"
              value={shopPhone}
              onChange={(e) => setShopPhone(e.target.value)}
            />
            <Input
              id="admin-shop-gst"
              label="GST Number (Optional)"
              placeholder="27ABCDE1234F1Z5"
              value={gstNumber}
              onChange={(e) => setGstNumber(e.target.value)}
            />
          </div>
          <Input
            id="admin-shop-address"
            label="Shop Address"
            placeholder="Shop 12, Baner Road"
            value={shopAddress}
            onChange={(e) => setShopAddress(e.target.value)}
          />
          <div className="grid grid-2">
            <Input
              id="admin-shop-city"
              label="Location"
              placeholder="Pune (411001)"
              value={city}
              onChange={(e) => setCity(e.target.value)}
              error={formError}
              required
            />
            <Input
              id="admin-shop-pincode"
              label="Pincode"
              maxLength={6}
              placeholder="411001"
              value={pincode}
              onChange={(e) => setPincode(e.target.value)}
            />
          </div>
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
          <div className="stack-md">
            <div className="row-between">
              <span className="text-muted">Store Status</span>
              <div className="row-wrap">
                <StatusBadge status={detailTarget.status} />
                <StatusBadge status={detailTarget.isAcceptingOrders === false ? 'offline' : 'active'}>
                  {detailTarget.isAcceptingOrders === false ? 'Orders Paused' : 'Accepting Orders'}
                </StatusBadge>
              </div>
            </div>

            <div className="stack-sm">
              <div className="row-between">
                <span className="text-muted">Shop Name</span>
                <strong>{detailTarget.name || '—'}</strong>
              </div>
              <div className="row-between">
                <span className="text-muted">Owner Name</span>
                <strong>{detailTarget.owner || '—'}</strong>
              </div>
              <div className="row-between">
                <span className="text-muted">Shopkeeper Username</span>
                <code>{detailTarget.username || 'Assigned on approval'}</code>
              </div>
              <div className="row-between">
                <span className="text-muted">Email</span>
                <span>{detailTarget.email || '—'}</span>
              </div>
              <div className="row-between">
                <span className="text-muted">Mobile Number</span>
                <span>{detailTarget.phone || '—'}</span>
              </div>
              <div className="row-between">
                <span className="text-muted">GST Number</span>
                <span>{detailTarget.gstNumber || '—'}</span>
              </div>
              <div className="row-between">
                <span className="text-muted">FSSAI / Trade License</span>
                <span>{detailTarget.fssaiLicence || detailTarget.licenseNumber || '—'}</span>
              </div>
              <div className="row-between">
                <span className="text-muted">Shop Address</span>
                <span>{detailTarget.address || '—'}</span>
              </div>
              <div className="row-between">
                <span className="text-muted">City / Pincode</span>
                <span>
                  {[detailTarget.city, detailTarget.pincode].filter(Boolean).join(' • ') || '—'}
                </span>
              </div>
              <div className="row-between">
                <span className="text-muted">Operating Hours</span>
                <span>{detailTarget.openingHours || 'Standard hours'}</span>
              </div>
              <div className="row-between">
                <span className="text-muted">Registered On</span>
                <span>
                  {detailTarget.createdAt ? String(detailTarget.createdAt).slice(0, 10) : '—'}
                </span>
              </div>
              {detailTarget.approvedAt && (
                <div className="row-between">
                  <span className="text-muted">Approved On</span>
                  <span>{String(detailTarget.approvedAt).slice(0, 10)}</span>
                </div>
              )}
            </div>

            <div className="stack-sm">
              <strong>Shop Photo &amp; Uploaded KYC Documents</strong>
              {(detailTarget.documents || []).length > 0 ? (
                <div className="stack-sm">
                  {detailTarget.documents.map((doc) => {
                    const isPhoto = String(doc.documentType).startsWith('shop_photo');
                    return (
                      <div key={doc.id || `${doc.documentType}-${doc.fileName}`} className="stack-xs">
                        <div className="row-between">
                          <span className="text-muted">
                            {isPhoto ? 'Shop Photo' : doc.documentType.replace(/_/g, ' ')}:{' '}
                            <strong>{doc.fileName}</strong>
                          </span>
                          <div className="row-wrap">
                            <StatusBadge status={doc.verificationStatus || 'pending'} />
                            {doc.fileUrl && (
                              <a
                                href={doc.fileUrl}
                                target="_blank"
                                rel="noreferrer"
                                className="btn btn-outline btn-sm"
                              >
                                View
                              </a>
                            )}
                          </div>
                        </div>
                        {isPhoto && doc.fileUrl && (
                          <img
                            src={doc.fileUrl}
                            alt={doc.fileName}
                            style={{
                              maxWidth: '100%',
                              maxHeight: '140px',
                              borderRadius: '8px',
                              objectFit: 'cover',
                              border: '1px solid var(--color-border)',
                            }}
                          />
                        )}
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div className="row-between">
                  <span className="text-muted">Files</span>
                  <span>
                    {detailTarget.photoName || '—'} / {detailTarget.documentName || '—'}
                  </span>
                </div>
              )}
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
        onConfirm={async () => {
          const target = deleteTarget;
          setDeleteTarget(null);
          const res = await removeShopRequest(target.id);
          if (res?.ok === false) {
            setFeedback({ variant: 'danger', text: res.error || 'Could not remove shopkeeper.' });
          } else {
            setFeedback({ variant: 'success', text: `Removed ${target.name}.` });
          }
        }}
      />
    </div>
  );
}

export default ShopkeepersPage;
