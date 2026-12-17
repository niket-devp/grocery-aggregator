'use client';

import { useMemo, useState } from 'react';
import PageHeader from '../../components/common/PageHeader';
import Card from '../../components/common/Card';
import StatCard from '../../components/common/StatCard';
import Button from '../../components/common/Button';
import DataTable from '../../components/common/DataTable';
import StatusBadge from '../../components/common/StatusBadge';
import Modal from '../../components/common/Modal';
import ConfirmDialog from '../../components/common/ConfirmDialog';
import Input from '../../components/common/Input';
import SearchBar from '../../components/common/SearchBar';
import Dropdown from '../../components/common/Dropdown';
import Notification from '../../components/common/Notification';
import EmptyState from '../../components/common/EmptyState';
import { ADMIN_CATEGORY_OPTIONS } from '../../constants/categories';
import { getProductAccessStatus, useAdmin } from '../../context/AdminContext';

const UNIT_OPTIONS = [
  { label: '1 kg', value: '1 kg' },
  { label: '500 g', value: '500 g' },
  { label: '250 g', value: '250 g' },
  { label: '5 kg', value: '5 kg' },
  { label: '1 L', value: '1 L' },
  { label: '500 ml', value: '500 ml' },
  { label: '750 ml', value: '750 ml' },
  { label: '6 pcs', value: '6 pcs' },
  { label: '12 pcs', value: '12 pcs' },
  { label: '1 unit', value: '1 unit' },
];

const ACCESS_FILTER_OPTIONS = [
  { label: 'Allowed Products', value: 'allowed' },
  { label: 'Restricted Products', value: 'restricted' },
];

function parsePincodeList(raw) {
  return Array.from(
    new Set(
      String(raw || '')
        .split(/[,\s]+/)
        .map((pin) => pin.trim())
        .filter((pin) => /^\d{6}$/.test(pin))
    )
  );
}

function MasterProductsPage() {
  const {
    products,
    categoryOptions = ADMIN_CATEGORY_OPTIONS,
    addProduct,
    updateProduct,
    removeProduct,
    setProductPincodeAccess,
    permissionRequests,
    resolvePermissionRequest,
    pincodeNeighbors = [],
    addPincodeNeighbor,
    removePincodeNeighbor,
  } = useAdmin();

  const [search, setSearch] = useState('');
  const [accessFilter, setAccessFilter] = useState('');
  const [pincodeFilter, setPincodeFilter] = useState('');
  const [showCatalog, setShowCatalog] = useState(true);
  const [showRequests, setShowRequests] = useState(true);
  const [showNeighbors, setShowNeighbors] = useState(false);
  const [feedback, setFeedback] = useState(null);

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState(null);
  const [name, setName] = useState('');
  const [category, setCategory] = useState(categoryOptions[0]?.value || 'Dairy & Bakery');
  const [unit, setUnit] = useState('1 kg');
  const [mrp, setMrp] = useState('');
  const [threshold, setThreshold] = useState('10');
  const [allowedInput, setAllowedInput] = useState('');
  const [restrictedInput, setRestrictedInput] = useState('');
  const [formError, setFormError] = useState('');

  const [sourcePinDraft, setSourcePinDraft] = useState('');
  const [nearestPinDraft, setNearestPinDraft] = useState('');
  const [distanceDraft, setDistanceDraft] = useState('2.5');
  const [neighborError, setNeighborError] = useState('');

  const [pincodeModalProductId, setPincodeModalProductId] = useState(null);
  const [pincodeDraft, setPincodeDraft] = useState('');
  const [pincodeError, setPincodeError] = useState('');

  const [deleteTarget, setDeleteTarget] = useState(null);

  const pincodeModalProduct =
    products.find((p) => p.id === pincodeModalProductId) || null;

  const allowedCount = products.filter(
    (p) => getProductAccessStatus(p) === 'allowed'
  ).length;
  const restrictedCount = products.length - allowedCount;

  const filteredProducts = useMemo(() => {
    const q = search.trim().toLowerCase();
    const pinQ = pincodeFilter.trim();

    return products.filter((item) => {
      const accessStatus = getProductAccessStatus(item);
      const allowedPins = item.allowedPincodes || [];
      const restrictedPins = item.restrictedPincodes || [];

      const matchesQuery =
        !q ||
        item.name.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q);

      if (!matchesQuery) return false;

      if (pinQ) {
        const inAllowed = allowedPins.some((p) => p.includes(pinQ));
        const inRestricted = restrictedPins.some((p) => p.includes(pinQ));

        if (accessFilter === 'allowed') {
          return (inAllowed || allowedPins.length === 0) && !inRestricted;
        }
        if (accessFilter === 'restricted') {
          return inRestricted;
        }
        return inAllowed || inRestricted;
      }

      return !accessFilter || accessStatus === accessFilter;
    });
  }, [products, search, accessFilter, pincodeFilter]);

  const openAddModal = () => {
    setEditingProduct(null);
    setName('');
    setCategory(categoryOptions[0]?.value || 'Dairy & Bakery');
    setUnit('1 kg');
    setMrp('');
    setThreshold('10');
    setAllowedInput('');
    setRestrictedInput('');
    setFormError('');
    setIsModalOpen(true);
  };

  const openEditModal = (product) => {
    setEditingProduct(product);
    setName(product.name);
    setCategory(product.category || categoryOptions[0]?.value || 'Dairy & Bakery');
    setUnit(product.unit || '1 kg');
    setMrp(String(product.mrp));
    setThreshold(String(product.threshold ?? 10));
    setAllowedInput((product.allowedPincodes || []).join(', '));
    setRestrictedInput((product.restrictedPincodes || []).join(', '));
    setFormError('');
    setIsModalOpen(true);
  };

  const handleSave = async (event) => {
    event.preventDefault();
    const numericThreshold = Number(threshold);
    if (
      !name.trim() ||
      Number(mrp) <= 0 ||
      Number.isNaN(numericThreshold) ||
      numericThreshold < 0
    ) {
      setFormError('Enter product name, valid positive MRP, and non-negative threshold.');
      return;
    }

    const restrictedPincodes = parsePincodeList(restrictedInput);
    const allowedPincodes = parsePincodeList(allowedInput).filter(
      (pin) => !restrictedPincodes.includes(pin)
    );

    if (editingProduct) {
      const res = await updateProduct(editingProduct.id, {
        name: name.trim(),
        category,
        unit,
        mrp: Number(mrp),
        threshold: numericThreshold,
        allowedPincodes,
        restrictedPincodes,
      });
      if (res?.ok === false) {
        setFormError(res.error || 'Could not update product.');
        return;
      }
      setFeedback({ variant: 'success', text: `Updated ${name.trim()} in master catalog.` });
    } else {
      const res = await addProduct({
        name: name.trim(),
        category,
        unit,
        mrp: Number(mrp),
        threshold: numericThreshold,
        allowedPincodes,
        restrictedPincodes,
      });
      if (res?.ok === false) {
        setFormError(res.error || 'Could not create product.');
        return;
      }
      setFeedback({ variant: 'success', text: `Added ${name.trim()} to master catalog.` });
    }
    setIsModalOpen(false);
  };

  const handlePincodeAction = async (action, targetPincode = pincodeDraft) => {
    if (!pincodeModalProduct) return;
    const res = await setProductPincodeAccess({
      productId: pincodeModalProduct.id,
      pincode: targetPincode,
      action,
    });
    if (!res.ok) {
      setPincodeError(res.error);
      return;
    }
    setPincodeError('');
    if (targetPincode === pincodeDraft) {
      setPincodeDraft('');
    }
    setFeedback({
      variant: 'success',
      text: `Updated pincode ${targetPincode} (${action}) for ${pincodeModalProduct.name}.`,
    });
  };

  const handleSaveNeighbor = async (event) => {
    event.preventDefault();
    const res = await addPincodeNeighbor({
      sourcePincode: sourcePinDraft,
      nearestPincode: nearestPinDraft,
      distanceKm: distanceDraft,
    });
    if (!res?.ok) {
      setNeighborError(res?.error || 'Could not save neighbor mapping.');
      return;
    }
    setNeighborError('');
    setSourcePinDraft('');
    setNearestPinDraft('');
    setFeedback({
      variant: 'success',
      text: `Saved 1-level fallback: ${res.neighbor.source_pincode} → ${res.neighbor.nearest_pincode}.`,
    });
  };

  const productColumns = [
    { key: 'name', header: 'Product', sortable: true },
    { key: 'category', header: 'Category' },
    { key: 'mrp', header: 'MRP (₹)', align: 'right', sortable: true },
    { key: 'threshold', header: 'Threshold', align: 'right', sortable: true },
    {
      key: 'actions',
      header: 'Actions',
      align: 'right',
      render: (row) => (
        <div className="row-wrap" style={{ justifyContent: 'flex-end' }}>
          <Button
            size="sm"
            variant="outline"
            onClick={() => {
              setPincodeModalProductId(row.id);
              setPincodeDraft('');
              setPincodeError('');
            }}
          >
            Pincodes
          </Button>
          <Button size="sm" variant="secondary" onClick={() => openEditModal(row)}>
            Edit
          </Button>
          <Button size="sm" variant="ghost" onClick={() => setDeleteTarget(row)}>
            Remove
          </Button>
        </div>
      ),
    },
  ];

  const requestColumns = [
    { key: 'shopName', header: 'Shopkeeper' },
    { key: 'productName', header: 'Requested Product' },
    {
      key: 'kindLabel',
      header: 'Request Type',
      render: (row) => (
        <span className="text-muted">{row.kindLabel || 'Catalog Permission'}</span>
      ),
    },
    {
      key: 'status',
      header: 'Status',
      render: (row) => <StatusBadge status={row.status} />,
    },
    {
      key: 'actions',
      header: 'Review',
      align: 'right',
      render: (row) =>
        row.status === 'pending' ? (
          <div className="row-wrap" style={{ justifyContent: 'flex-end' }}>
            <Button
              size="sm"
              variant="outline"
              onClick={async () => {
                const res = await resolvePermissionRequest(row.id, 'approved');
                if (res?.ok === false) {
                  setFeedback({ variant: 'danger', text: res.error || 'Could not approve request.' });
                  return;
                }
                setFeedback({ variant: 'success', text: `Approved request for ${row.productName}.` });
              }}
            >
              Approve
            </Button>
            <Button
              size="sm"
              variant="ghost"
              onClick={async () => {
                const res = await resolvePermissionRequest(row.id, 'rejected');
                if (res?.ok === false) {
                  setFeedback({ variant: 'danger', text: res.error || 'Could not reject request.' });
                  return;
                }
                setFeedback({ variant: 'success', text: `Rejected request for ${row.productName}.` });
              }}
            >
              Reject
            </Button>
          </div>
        ) : (
          <span className="text-muted">Reviewed</span>
        ),
    },
  ];

  const neighborColumns = [
    { key: 'source_pincode', header: 'Source Pincode' },
    { key: 'nearest_pincode', header: 'Fallback Nearest Pincode' },
    { key: 'distance_km', header: 'Distance (km)', align: 'right' },
    {
      key: 'actions',
      header: 'Action',
      align: 'right',
      render: (row) => (
        <Button
          size="sm"
          variant="ghost"
          onClick={async () => {
            await removePincodeNeighbor(row.pincode_neighbors_id || row.id);
            setFeedback({ variant: 'success', text: 'Removed fallback pincode mapping.' });
          }}
        >
          Remove
        </Button>
      ),
    },
  ];

  return (
    <div className="stack-lg">
      <PageHeader
        title="Master Product Catalog"
        subtitle="Manage products, allow or restrict pincodes, filter allowed/restricted items, and review permission requests on one screen."
        actions={<Button onClick={openAddModal}>Add Product</Button>}
      />

      {feedback && (
        <Notification
          variant={feedback.variant}
          message={feedback.text}
          onDismiss={() => setFeedback(null)}
        />
      )}

      <div className="grid grid-3">
        <StatCard label="All Products" value={`${products.length}`} hint="Master catalog items" />
        <StatCard label="Allowed Products" value={`${allowedCount}`} hint="No restricted pincodes" />
        <StatCard
          label="Restricted Products"
          value={`${restrictedCount}`}
          hint="Blocked in selected pincodes"
        />
      </div>

      <Card title="Visible Sections" subtitle="Click either option to show/hide individually, or enable both together vertically.">
        <div className="row-wrap">
          <Button
            type="button"
            size="sm"
            variant={showCatalog ? 'primary' : 'outline'}
            aria-pressed={showCatalog}
            onClick={() => setShowCatalog((prev) => !prev)}
          >
            Common Product List ({filteredProducts.length})
          </Button>
          <Button
            type="button"
            size="sm"
            variant={showRequests ? 'primary' : 'outline'}
            aria-pressed={showRequests}
            onClick={() => setShowRequests((prev) => !prev)}
          >
            Selling Permission Requests ({permissionRequests.length})
          </Button>
          <Button
            type="button"
            size="sm"
            variant={showNeighbors ? 'primary' : 'outline'}
            aria-pressed={showNeighbors}
            onClick={() => setShowNeighbors((prev) => !prev)}
          >
            Nearest Pincode Fallbacks ({pincodeNeighbors.length})
          </Button>
          {(!showCatalog || !showRequests) && (
            <Button
              type="button"
              size="sm"
              variant="secondary"
              onClick={() => {
                setShowCatalog(true);
                setShowRequests(true);
              }}
            >
              Show Both
            </Button>
          )}
        </div>
      </Card>

      {showCatalog && (
        <>
          <Card>
            <div className="grid grid-3">
              <div className="field">
                <span className="field-label">Search Products</span>
                <SearchBar
                  value={search}
                  onChange={setSearch}
                  ariaLabel="Search master products"
                  placeholder="Search by product name or category..."
                />
              </div>
              <Dropdown
                id="mp-access-filter"
                label="Filter Products"
                placeholder="All Products"
                options={ACCESS_FILTER_OPTIONS}
                value={accessFilter}
                onChange={(e) => setAccessFilter(e.target.value)}
              />
              <Input
                id="mp-pincode-filter"
                label="Filter by Pincode"
                maxLength={6}
                placeholder="e.g. 411001"
                value={pincodeFilter}
                onChange={(e) => setPincodeFilter(e.target.value)}
              />
            </div>
          </Card>

          <Card
            title="Common Product List"
            subtitle="Allow or restrict pincodes per product directly from the catalog."
          >
            <DataTable
              columns={productColumns}
              data={filteredProducts}
              ariaLabel="Master products table"
            />
          </Card>
        </>
      )}

      {showRequests && (
        <Card
          title="Selling Permission Requests"
          subtitle="Pending requests from shopkeepers wanting to sell restricted/new items."
        >
          <DataTable
            columns={requestColumns}
            data={permissionRequests}
            ariaLabel="Permission requests table"
          />
        </Card>
      )}

      {showNeighbors && (
        <Card
          title="1-Level Nearest Pincode Fallbacks"
          subtitle="If no store has stock in Source Pincode, storefront checks these direct nearest pincodes (1-hop only)."
        >
          <div className="stack-md">
            <form className="grid grid-4" onSubmit={handleSaveNeighbor}>
              <Input
                id="neighbor-source-pin"
                label="Source Pincode"
                maxLength={6}
                placeholder="411001"
                value={sourcePinDraft}
                onChange={(e) => setSourcePinDraft(e.target.value)}
              />
              <Input
                id="neighbor-nearest-pin"
                label="Nearest Pincode"
                maxLength={6}
                placeholder="411004"
                value={nearestPinDraft}
                onChange={(e) => setNearestPinDraft(e.target.value)}
              />
              <Input
                id="neighbor-distance"
                label="Distance (km)"
                type="number"
                step="0.1"
                value={distanceDraft}
                onChange={(e) => setDistanceDraft(e.target.value)}
                error={neighborError}
              />
              <div className="field" style={{ justifyContent: 'flex-end' }}>
                <Button type="submit" size="sm">
                  Save Mapping
                </Button>
              </div>
            </form>
            <DataTable
              columns={neighborColumns}
              data={pincodeNeighbors}
              rowKey={(r) => r.pincode_neighbors_id || r.id}
              ariaLabel="Nearest pincode fallback table"
            />
          </div>
        </Card>
      )}

      {!showCatalog && !showRequests && !showNeighbors && (
        <EmptyState
          icon="📋"
          title="No section selected"
          description="Select Common Product List, Selling Permission Requests, or both above to view."
          action={
            <Button
              onClick={() => {
                setShowCatalog(true);
                setShowRequests(true);
              }}
            >
              Show Both Sections
            </Button>
          }
        />
      )}

      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title={editingProduct ? `Edit ${editingProduct.name}` : 'Add Master Product'}
      >
        <form className="stack-md" onSubmit={handleSave} noValidate>
          <Input
            id="mp-name"
            label="Product Name"
            placeholder="Fresh Cow Milk"
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
          />
          <div className="grid grid-2">
            <Dropdown
              id="mp-category"
              label="Category"
              options={categoryOptions}
              value={category}
              onChange={(e) => setCategory(e.target.value)}
            />
            <Dropdown
              id="mp-unit"
              label="Unit"
              options={UNIT_OPTIONS}
              value={unit}
              onChange={(e) => setUnit(e.target.value)}
            />
          </div>
          <div className="grid grid-2">
            <Input
              id="mp-mrp"
              label="MRP (₹)"
              type="number"
              placeholder="72"
              value={mrp}
              onChange={(e) => setMrp(e.target.value)}
              required
            />
            <Input
              id="mp-threshold"
              label="Low-Stock Threshold"
              type="number"
              min="0"
              placeholder="10"
              value={threshold}
              onChange={(e) => setThreshold(e.target.value)}
              error={formError}
              required
            />
          </div>
          <Input
            id="mp-allowed-pins"
            label="Allowed Pincodes (comma-separated)"
            placeholder="411001, 400001"
            value={allowedInput}
            onChange={(e) => setAllowedInput(e.target.value)}
          />
          <Input
            id="mp-restricted-pins"
            label="Restricted Pincodes (comma-separated)"
            placeholder="400002"
            value={restrictedInput}
            onChange={(e) => setRestrictedInput(e.target.value)}
          />
          <div className="row-wrap" style={{ justifyContent: 'flex-end' }}>
            <Button variant="secondary" onClick={() => setIsModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit">{editingProduct ? 'Update Product' : 'Save Product'}</Button>
          </div>
        </form>
      </Modal>

      <Modal
        isOpen={Boolean(pincodeModalProduct)}
        onClose={() => setPincodeModalProductId(null)}
        title={
          pincodeModalProduct
            ? `Pincode Access — ${pincodeModalProduct.name}`
            : 'Pincode Access'
        }
      >
        {pincodeModalProduct && (
          <div className="stack-md">
            <div className="row-between">
              <span className="text-muted">Current Access Rule</span>
              <StatusBadge status={getProductAccessStatus(pincodeModalProduct)} />
            </div>

            <div className="stack-sm">
              <Input
                id="mp-manage-pincode"
                label="Enter 6-Digit Pincode"
                maxLength={6}
                placeholder="411001"
                value={pincodeDraft}
                onChange={(e) => {
                  setPincodeDraft(e.target.value);
                  if (pincodeError) setPincodeError('');
                }}
                error={pincodeError}
              />
              <div className="row-wrap">
                <Button
                  type="button"
                  size="sm"
                  onClick={() => handlePincodeAction('allow')}
                >
                  Allow Pincode
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant="danger"
                  onClick={() => handlePincodeAction('restrict')}
                >
                  Restrict Pincode
                </Button>
              </div>
            </div>

            <div className="stack-sm">
              <strong>Allowed Pincodes</strong>
              {(pincodeModalProduct.allowedPincodes || []).length > 0 ? (
                <div className="row-wrap">
                  {pincodeModalProduct.allowedPincodes.map((pin) => (
                    <button
                      key={pin}
                      type="button"
                      className="badge badge-success"
                      style={{ cursor: 'pointer' }}
                      title={`Select ${pin}`}
                      onClick={() => {
                        setPincodeDraft(pin);
                        setPincodeError('');
                      }}
                    >
                      {pin}
                    </button>
                  ))}
                </div>
              ) : (
                <p className="text-muted">No specific pincodes added.</p>
              )}
            </div>

            <div className="stack-sm">
              <strong>Restricted Pincodes</strong>
              {(pincodeModalProduct.restrictedPincodes || []).length > 0 ? (
                <div className="row-wrap">
                  {pincodeModalProduct.restrictedPincodes.map((pin) => (
                    <button
                      key={pin}
                      type="button"
                      className="badge badge-danger"
                      style={{ cursor: 'pointer' }}
                      title={`Select ${pin}`}
                      onClick={() => {
                        setPincodeDraft(pin);
                        setPincodeError('');
                      }}
                    >
                      {pin}
                    </button>
                  ))}
                </div>
              ) : (
                <p className="text-muted">No restricted pincodes.</p>
              )}
            </div>
          </div>
        )}
      </Modal>

      <ConfirmDialog
        isOpen={Boolean(deleteTarget)}
        title="Remove Product"
        message={deleteTarget ? `Remove ${deleteTarget.name} from master catalog?` : ''}
        confirmLabel="Remove"
        onCancel={() => setDeleteTarget(null)}
        onConfirm={async () => {
          const target = deleteTarget;
          setDeleteTarget(null);
          const res = await removeProduct(target.id);
          if (res?.ok === false) {
            setFeedback({ variant: 'danger', text: res.error || 'Could not remove product.' });
          } else {
            setFeedback({ variant: 'success', text: `Removed ${target.name} from master catalog.` });
          }
        }}
      />
    </div>
  );
}

export default MasterProductsPage;
