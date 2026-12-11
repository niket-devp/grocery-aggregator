import { useState } from 'react';
import PageHeader from '../../components/common/PageHeader';
import DataTable from '../../components/common/DataTable';
import StatusBadge from '../../components/common/StatusBadge';
import Button from '../../components/common/Button';
import Modal from '../../components/common/Modal';
import Input from '../../components/common/Input';
import Notification from '../../components/common/Notification';
import { getShopItemStockStatus, useShopkeeper } from '../../context/ShopkeeperContext';

function InventoryPricingPage() {
  const { myProducts, updateProductInventory } = useShopkeeper();

  const [editingItem, setEditingItem] = useState(null);
  const [stock, setStock] = useState('');
  const [threshold, setThreshold] = useState('');
  const [error, setError] = useState('');
  const [feedback, setFeedback] = useState('');

  const openStockModal = (item) => {
    setEditingItem(item);
    setStock(String(item.stock));
    setThreshold(String(item.threshold));
    setError('');
  };

  const handleSave = (event) => {
    event.preventDefault();
    if (!editingItem) return;

    const result = updateProductInventory({
      productId: editingItem.id,
      stock,
      threshold,
    });
    if (!result.ok) {
      setError(result.error);
      return;
    }

    setFeedback(`Updated inventory for ${editingItem.name}.`);
    setEditingItem(null);
  };

  const columns = [
    { key: 'name', header: 'Product', sortable: true },
    { key: 'stock', header: 'Available Stock', align: 'right', sortable: true },
    { key: 'reservedStock', header: 'Reserved', align: 'right' },
    { key: 'threshold', header: 'Low-Stock Min', align: 'right' },
    {
      key: 'status',
      header: 'Status',
      render: (row) => (
        <StatusBadge status={getShopItemStockStatus(row.stock, row.threshold)} />
      ),
    },
    {
      key: 'action',
      header: 'Manage',
      align: 'right',
      render: (row) => (
        <div className="row-wrap" style={{ justifyContent: 'flex-end' }}>
          <Button
            size="sm"
            variant="outline"
            onClick={() =>
              updateProductInventory({
                productId: row.id,
                stock: row.stock + 10,
                threshold: row.threshold,
              })
            }
          >
            Restock +10
          </Button>
          <Button size="sm" variant="secondary" onClick={() => openStockModal(row)}>
            Edit Stock
          </Button>
        </div>
      ),
    },
  ];

  return (
    <div className="stack-lg">
      <PageHeader
        title="Inventory & Pricing"
        subtitle="View available and reserved stock quantities, restock items, and configure low-stock alerts."
      />

      {feedback && (
        <Notification variant="success" message={feedback} onDismiss={() => setFeedback('')} />
      )}

      <DataTable
        columns={columns}
        data={myProducts}
        ariaLabel="Shopkeeper inventory and pricing"
      />

      <Modal
        isOpen={Boolean(editingItem)}
        onClose={() => setEditingItem(null)}
        title={editingItem ? `Edit Stock — ${editingItem.name}` : 'Edit Stock'}
      >
        <form className="stack-md" onSubmit={handleSave} noValidate>
          <Input
            id="inv-stock-qty"
            label="Available Stock Quantity"
            type="number"
            value={stock}
            onChange={(e) => setStock(e.target.value)}
            required
          />
          <Input
            id="inv-threshold"
            label="Low-Stock Alert Threshold"
            type="number"
            value={threshold}
            onChange={(e) => setThreshold(e.target.value)}
            error={error}
            required
          />
          <div className="row-wrap" style={{ justifyContent: 'flex-end' }}>
            <Button variant="secondary" onClick={() => setEditingItem(null)}>
              Cancel
            </Button>
            <Button type="submit">Save Inventory</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

export default InventoryPricingPage;
