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
import { useAdmin } from '../../context/AdminContext';

const CATEGORY_OPTIONS = [
  { label: 'Dairy & Bakery', value: 'Dairy & Bakery' },
  { label: 'Fruits & Veg', value: 'Fruits & Veg' },
  { label: 'Staples & Grains', value: 'Staples & Grains' },
  { label: 'Beverages', value: 'Beverages' },
];

function MasterProductsPage() {
  const {
    products,
    addProduct,
    updateProduct,
    removeProduct,
    permissionRequests,
    resolvePermissionRequest,
  } = useAdmin();

  const [search, setSearch] = useState('');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState(null);
  const [name, setName] = useState('');
  const [category, setCategory] = useState('Dairy & Bakery');
  const [unit, setUnit] = useState('');
  const [mrp, setMrp] = useState('');
  const [formError, setFormError] = useState('');
  const [deleteTarget, setDeleteTarget] = useState(null);

  const filteredProducts = useMemo(() => {
    const q = search.trim().toLowerCase();
    return products.filter(
      (item) =>
        !q ||
        item.name.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q)
    );
  }, [products, search]);

  const openAddModal = () => {
    setEditingProduct(null);
    setName('');
    setCategory('Dairy & Bakery');
    setUnit('');
    setMrp('');
    setFormError('');
    setIsModalOpen(true);
  };

  const openEditModal = (product) => {
    setEditingProduct(product);
    setName(product.name);
    setCategory(product.category);
    setUnit(product.unit);
    setMrp(String(product.mrp));
    setFormError('');
    setIsModalOpen(true);
  };

  const handleSave = (event) => {
    event.preventDefault();
    if (!name.trim() || !unit.trim() || Number(mrp) <= 0) {
      setFormError('Enter product name, unit, and a valid positive MRP.');
      return;
    }

    if (editingProduct) {
      updateProduct(editingProduct.id, {
        name: name.trim(),
        category,
        unit: unit.trim(),
        mrp: Number(mrp),
      });
    } else {
      addProduct({
        name: name.trim(),
        category,
        unit: unit.trim(),
        mrp: Number(mrp),
      });
    }
    setIsModalOpen(false);
  };

  const productColumns = [
    { key: 'name', header: 'Product', sortable: true },
    { key: 'category', header: 'Category' },
    { key: 'unit', header: 'Unit' },
    { key: 'mrp', header: 'MRP (₹)', align: 'right', sortable: true },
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
        subtitle="Add, edit, and remove common products, and review shopkeeper permission requests."
        actions={<Button onClick={openAddModal}>Add Product</Button>}
      />

      <Card>
        <div className="field">
          <span className="field-label">Search Products</span>
          <SearchBar
            value={search}
            onChange={setSearch}
            ariaLabel="Search master products"
            placeholder="Search by product name or category..."
          />
        </div>
      </Card>

      <Card
        title="Common Product List"
        subtitle="Central catalog items available for shopkeepers to accept."
      >
        <DataTable
          columns={productColumns}
          data={filteredProducts}
          ariaLabel="Master products table"
        />
      </Card>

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
          <Input
            id="mp-unit"
            label="Unit / Weight"
            placeholder="1 L"
            value={unit}
            onChange={(e) => setUnit(e.target.value)}
            required
          />
          <Input
            id="mp-mrp"
            label="MRP (₹)"
            type="number"
            placeholder="72"
            value={mrp}
            onChange={(e) => setMrp(e.target.value)}
            error={formError}
            required
          />
          <div className="row-wrap" style={{ justifyContent: 'flex-end' }}>
            <Button variant="secondary" onClick={() => setIsModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit">{editingProduct ? 'Update Product' : 'Save Product'}</Button>
          </div>
        </form>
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
