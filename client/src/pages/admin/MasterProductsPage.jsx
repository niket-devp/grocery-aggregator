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
import { getProductAccessStatus, useAdmin } from '../../context/AdminContext';

const CATEGORY_OPTIONS = [
  { label: 'Dairy & Bakery', value: 'Dairy & Bakery' },
  { label: 'Fruits & Veg', value: 'Fruits & Veg' },
  { label: 'Staples & Grains', value: 'Staples & Grains' },
  { label: 'Beverages', value: 'Beverages' },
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
    addProduct,
    updateProduct,
    removeProduct,
    setProductPincodeAccess,
    permissionRequests,
    resolvePermissionRequest,
  } = useAdmin();

  const [search, setSearch] = useState('');
  const [accessFilter, setAccessFilter] = useState('');
  const [pincodeFilter, setPincodeFilter] = useState('');
  const [showCatalog, setShowCatalog] = useState(true);
  const [showRequests, setShowRequests] = useState(true);
  const [feedback, setFeedback] = useState('');

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState(null);
  const [name, setName] = useState('');
  const [category, setCategory] = useState('Dairy & Bakery');
  const [mrp, setMrp] = useState('');
  const [threshold, setThreshold] = useState('10');
  const [allowedInput, setAllowedInput] = useState('');
  const [restrictedInput, setRestrictedInput] = useState('');
  const [formError, setFormError] = useState('');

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
    setCategory('Dairy & Bakery');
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
    setCategory(product.category);
    setMrp(String(product.mrp));
    setThreshold(String(product.threshold ?? 10));
    setAllowedInput((product.allowedPincodes || []).join(', '));
    setRestrictedInput((product.restrictedPincodes || []).join(', '));
    setFormError('');
    setIsModalOpen(true);
  };

  const handleSave = (event) => {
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
      updateProduct(editingProduct.id, {
        name: name.trim(),
        category,
        mrp: Number(mrp),
        threshold: numericThreshold,
        allowedPincodes,
        restrictedPincodes,
      });
      setFeedback(`Updated ${name.trim()} in master catalog.`);
    } else {
      addProduct({
        name: name.trim(),
        category,
        mrp: Number(mrp),
        threshold: numericThreshold,
        allowedPincodes,
        restrictedPincodes,
      });
      setFeedback(`Added ${name.trim()} to master catalog.`);
    }
    setIsModalOpen(false);
  };

  const handlePincodeAction = (action, targetPincode = pincodeDraft) => {
    if (!pincodeModalProduct) return;
    const res = setProductPincodeAccess({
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
    setFeedback(
      `Updated pincode ${targetPincode} (${action}) for ${pincodeModalProduct.name}.`
    );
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
              onClick={() => resolvePermissionRequest(row.id, 'approved')}
            >
              Approve
            </Button>
            <Button
              size="sm"
              variant="ghost"
              onClick={() => resolvePermissionRequest(row.id, 'rejected')}
            >
              Reject
            </Button>
          </div>
        ) : (
          <span className="text-muted">Reviewed</span>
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
        <Notification variant="success" message={feedback} onDismiss={() => setFeedback('')} />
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

      {!showCatalog && !showRequests && (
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
          <Dropdown
            id="mp-category"
            label="Category"
            options={CATEGORY_OPTIONS}
            value={category}
            onChange={(e) => setCategory(e.target.value)}
          />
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
        onConfirm={() => {
          removeProduct(deleteTarget.id);
          setDeleteTarget(null);
        }}
      />
    </div>
  );
}

export default MasterProductsPage;
