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
import { useDelivery } from '../../context/DeliveryContext';

const STATUS_FILTER_OPTIONS = [
  { label: 'Active', value: 'active' },
  { label: 'Inactive', value: 'inactive' },
  { label: 'Pending Approval', value: 'pending' },
];

const PARTNER_STATE_OPTIONS = [
  { label: 'Active', value: 'active' },
  { label: 'Inactive', value: 'inactive' },
  { label: 'Pending', value: 'pending' },
];

const VEHICLE_OPTIONS = [
  { label: 'EV Scooter', value: 'EV Scooter' },
  { label: 'Motorbike', value: 'Motorbike' },
  { label: 'Petrol Scooter', value: 'Petrol Scooter' },
  { label: 'E-Cycle', value: 'E-Cycle' },
];

function DeliveryPartnersPage() {
  const {
    partnerRequests,
    adminPartnersLoading,
    refreshAdminDeliveryPartners,
    approvePartnerRequest,
    removePartnerRequest,
    addPartnerDirect,
    updatePartnerRequest,
  } = useDelivery();

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [feedback, setFeedback] = useState(null);

  const [formModalOpen, setFormModalOpen] = useState(false);
  const [editingPartner, setEditingPartner] = useState(null);
  const [partnerName, setPartnerName] = useState('');
  const [partnerEmail, setPartnerEmail] = useState('');
  const [partnerPhone, setPartnerPhone] = useState('');
  const [city, setCity] = useState('');
  const [pincode, setPincode] = useState('');
  const [vehicleType, setVehicleType] = useState('EV Scooter');
  const [vehicleNumber, setVehicleNumber] = useState('');
  const [licenseNumber, setLicenseNumber] = useState('');
  const [partnerStatus, setPartnerStatus] = useState('active');
  const [formError, setFormError] = useState('');

  const [detailTarget, setDetailTarget] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);

  useEffect(() => {
    if (getAccessToken('admin')) {
      refreshAdminDeliveryPartners();
    }
  }, [refreshAdminDeliveryPartners]);

  const filteredPartners = useMemo(() => {
    const q = search.trim().toLowerCase();
    return partnerRequests.filter((item) => {
      const matchesQuery =
        !q ||
        item.name.toLowerCase().includes(q) ||
        (item.email || '').toLowerCase().includes(q) ||
        (item.city || '').toLowerCase().includes(q) ||
        (item.pincode || '').includes(q) ||
        (item.vehicleNumber || '').toLowerCase().includes(q);
      const matchesStatus = !statusFilter || item.status === statusFilter;
      return matchesQuery && matchesStatus;
    });
  }, [partnerRequests, search, statusFilter]);

  const openAddModal = () => {
    setEditingPartner(null);
    setPartnerName('');
    setPartnerEmail('');
    setPartnerPhone('');
    setCity('');
    setPincode('');
    setVehicleType('EV Scooter');
    setVehicleNumber('');
    setLicenseNumber('');
    setPartnerStatus('active');
    setFormError('');
    setFormModalOpen(true);
  };

  const openEditModal = (partner) => {
    setEditingPartner(partner);
    setPartnerName(partner.name || '');
    setPartnerEmail(partner.email || '');
    setPartnerPhone(partner.phone || '');
    setCity(partner.city || '');
    setPincode(partner.pincode || '');
    setVehicleType(partner.vehicleType || 'EV Scooter');
    setVehicleNumber(partner.vehicleNumber || '');
    setLicenseNumber(partner.licenseNumber || '');
    setPartnerStatus(partner.status || 'active');
    setFormError('');
    setFormModalOpen(true);
  };

  const handleSavePartner = async (event) => {
    event.preventDefault();
    if (!partnerName.trim() || !city.trim()) {
      setFormError('Partner name and zone/location are required.');
      return;
    }

    const isBackendMode = Boolean(getAccessToken('admin'));
    if (isBackendMode && !editingPartner) {
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(partnerEmail.trim())) {
        setFormError('Valid partner email is required.');
        return;
      }
      if (!/^\d{10}$/.test(partnerPhone.replace(/\D/g, ''))) {
        setFormError('Enter a valid 10-digit contact number.');
        return;
      }
      if (!/^\d{6}$/.test(pincode.trim())) {
        setFormError('Enter a valid 6-digit service pincode.');
        return;
      }
    }

    if (editingPartner) {
      const res = await updatePartnerRequest(editingPartner.id, {
        name: partnerName.trim(),
        email: partnerEmail.trim().toLowerCase(),
        phone: partnerPhone.trim(),
        city: city.trim(),
        pincode: pincode.trim(),
        vehicleType,
        vehicleNumber: vehicleNumber.trim().toUpperCase(),
        licenseNumber: licenseNumber.trim().toUpperCase(),
        status: partnerStatus,
      });
      if (res?.ok === false) {
        setFormError(res.error || 'Could not update delivery partner.');
        return;
      }
      setFeedback({ variant: 'success', text: `Updated ${partnerName.trim()} (${partnerStatus}).` });
    } else {
      const res = await addPartnerDirect({
        name: partnerName.trim(),
        email: partnerEmail.trim(),
        phone: partnerPhone.trim(),
        city: city.trim(),
        pincode: pincode.trim(),
        vehicleType,
        vehicleNumber: vehicleNumber.trim(),
        licenseNumber: licenseNumber.trim(),
      });
      if (res?.ok === false) {
        setFormError(res.error || 'Could not add delivery partner.');
        return;
      }
      const credNote = res?.tempPassword
        ? ` Account created with temp password: ${res.tempPassword}`
        : '';
      setFeedback({ variant: 'success', text: `Added ${partnerName.trim()}.${credNote}` });
    }

    setFormModalOpen(false);
  };

  const handleStateChange = async (partner, nextState) => {
    const res = await updatePartnerRequest(partner.id, { status: nextState });
    if (res?.ok === false) {
      setFeedback({ variant: 'danger', text: res.error || 'Failed to update partner state.' });
      return;
    }
    setFeedback({
      variant: 'success',
      text: `Updated ${partner.name} partner state to ${nextState}.`,
    });
  };

  const columns = [
    { key: 'name', header: 'Partner Name', sortable: true },
    { key: 'city', header: 'Zone / Location' },
    { key: 'vehicleNumber', header: 'Vehicle' },
    {
      key: 'status',
      header: 'Status',
      render: (row) => <StatusBadge status={row.status} />,
    },
    {
      key: 'stateControl',
      header: 'Partner State',
      render: (row) => (
        <select
          className="field-input"
          style={{ width: 'auto', minWidth: '115px', padding: '0.3rem 0.5rem' }}
          aria-label={`Partner state for ${row.name}`}
          value={row.status}
          onChange={(e) => handleStateChange(row, e.target.value)}
        >
          {PARTNER_STATE_OPTIONS.map((opt) => (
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
                const res = await approvePartnerRequest(row.id);
                if (res?.ok === false) {
                  setFeedback({ variant: 'danger', text: res.error || 'Could not approve delivery partner.' });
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
        title="Delivery Partner Management"
        subtitle="Review partner requests, approve accounts, and update partner states (active, inactive, pending)."
        actions={<Button onClick={openAddModal}>Add Delivery Partner</Button>}
      />

      {feedback && (
        <Notification
          variant={feedback.variant}
          message={feedback.text}
          onDismiss={() => setFeedback(null)}
        />
      )}

      {adminPartnersLoading && (
        <p className="text-muted" role="status">
          Loading delivery partners...
        </p>
      )}

      <Card>
        <div className="grid grid-2">
          <div className="field">
            <span className="field-label">Search Partners</span>
            <SearchBar
              value={search}
              onChange={setSearch}
              ariaLabel="Search delivery partners"
              placeholder="Search partner, location, or vehicle..."
            />
          </div>
          <Dropdown
            id="partner-status-filter"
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
        data={filteredPartners}
        ariaLabel="Delivery partners directory"
      />

      <Modal
        isOpen={formModalOpen}
        onClose={() => setFormModalOpen(false)}
        title={editingPartner ? `Edit ${editingPartner.name}` : 'Add Delivery Partner'}
      >
        <form className="stack-md" onSubmit={handleSavePartner} noValidate>
          <Input
            id="admin-dp-name"
            label="Partner Name"
            placeholder="Rohan Verma"
            value={partnerName}
            onChange={(e) => setPartnerName(e.target.value)}
            required
          />
          <Input
            id="admin-dp-email"
            label="Partner Email"
            type="email"
            placeholder="rider@freshcart.in"
            value={partnerEmail}
            onChange={(e) => setPartnerEmail(e.target.value)}
          />
          <Input
            id="admin-dp-phone"
            label="Contact Number"
            type="tel"
            placeholder="9876543210"
            value={partnerPhone}
            onChange={(e) => setPartnerPhone(e.target.value)}
          />
          <Dropdown
            id="admin-dp-vehicle-type"
            label="Vehicle Type"
            options={VEHICLE_OPTIONS}
            value={vehicleType}
            onChange={(e) => setVehicleType(e.target.value)}
          />
          <div className="grid grid-2">
            <Input
              id="admin-dp-vehicle-no"
              label="Vehicle Number"
              placeholder="MH-12-AB-1042"
              value={vehicleNumber}
              onChange={(e) => setVehicleNumber(e.target.value)}
            />
            <Input
              id="admin-dp-license-no"
              label="License Number"
              placeholder="MH12-20230011223"
              value={licenseNumber}
              onChange={(e) => setLicenseNumber(e.target.value)}
            />
          </div>
          <div className="grid grid-2">
            <Input
              id="admin-dp-city"
              label="Location / Zone"
              placeholder="Pune (411001)"
              value={city}
              onChange={(e) => setCity(e.target.value)}
              error={formError}
              required
            />
            <Input
              id="admin-dp-pincode"
              label="Pincode"
              maxLength={6}
              placeholder="411001"
              value={pincode}
              onChange={(e) => setPincode(e.target.value)}
            />
          </div>
          {editingPartner && (
            <Dropdown
              id="admin-dp-state"
              label="Partner State"
              options={PARTNER_STATE_OPTIONS}
              value={partnerStatus}
              onChange={(e) => setPartnerStatus(e.target.value)}
            />
          )}
          <div className="row-wrap" style={{ justifyContent: 'flex-end' }}>
            <Button variant="secondary" onClick={() => setFormModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit">
              {editingPartner ? 'Update Partner' : 'Save Partner'}
            </Button>
          </div>
        </form>
      </Modal>

      <Modal
        isOpen={Boolean(detailTarget)}
        onClose={() => setDetailTarget(null)}
        title={detailTarget ? `Partner Details — ${detailTarget.name}` : 'Partner Details'}
      >
        {detailTarget && (
          <div className="stack-sm">
            <div className="row-between">
              <span className="text-muted">Email</span>
              <span>{detailTarget.email || '—'}</span>
            </div>
            <div className="row-between">
              <span className="text-muted">Contact</span>
              <span>{detailTarget.phone || '—'}</span>
            </div>
            <div className="row-between">
              <span className="text-muted">Vehicle</span>
              <span>
                {detailTarget.vehicleType || '—'} • {detailTarget.vehicleNumber || '—'}
              </span>
            </div>
            <div className="row-between">
              <span className="text-muted">License No.</span>
              <span>{detailTarget.licenseNumber || '—'}</span>
            </div>
            <div className="row-between">
              <span className="text-muted">Address / Zone</span>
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
        title="Remove Delivery Partner"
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
          const res = await removePartnerRequest(target.id);
          if (res?.ok === false) {
            setFeedback({ variant: 'danger', text: res.error || 'Could not remove delivery partner.' });
          } else {
            setFeedback({ variant: 'success', text: `Removed ${target.name}.` });
          }
        }}
      />
    </div>
  );
}

export default DeliveryPartnersPage;
