'use client';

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

  const [adjustTarget, setAdjustTarget] = useState(null);
  const [adjustMode, setAdjustMode] = useState('add');
  const [adjustQty, setAdjustQty] = useState('1');
  const [adjustError, setAdjustError] = useState('');

  const [feedback, setFeedback] = useState('');

  const openStockModal = (item) => {
    setEditingItem(item);
    setStock(String(item.stock));
    setThreshold(String(item.threshold));
    setError('');
  };

  const openAdjustModal = (item, mode) => {
    setAdjustTarget(item);
    setAdjustMode(mode);
    setAdjustQty('1');
    setAdjustError('');
  };

  const handleSave = async (event) => {
    event.preventDefault();
    if (!editingItem) return;

    const result = await updateProductInventory({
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

  const handleAdjustSave = async (event) => {
    event.preventDefault();
    if (!adjustTarget) return;

    const delta = Number(adjustQty);
    if (Number.isNaN(delta) || delta <= 0) {
      setAdjustError('Enter a quantity greater than 0.');
      return;
    }

    const nextStock =
      adjustMode === 'add' ? adjustTarget.stock + delta : adjustTarget.stock - delta;

    const result = await updateProductInventory({
      productId: adjustTarget.id,
      stock: nextStock,
      threshold: adjustTarget.threshold,
    });

    if (!result.ok) {
      setAdjustError(result.error);
      return;
    }

    setFeedback(
      `${adjustMode === 'add' ? 'Added' : 'Removed'} ${delta} units for ${adjustTarget.name}.`
    );
    setAdjustTarget(null);
  };

  const columns = [
    { key: 'name', header: 'Product', sortable: true },
    { key: 'unit', header: 'Unit' },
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
          <Button size="sm" variant="outline" onClick={() => openAdjustModal(row, 'add')}>
            Add
          </Button>
          <Button size="sm" variant="secondary" onClick={() => openStockModal(row)}>
            Edit Stock
          </Button>
          <Button size="sm" variant="ghost" onClick={() => openAdjustModal(row, 'remove')}>
            Remove
          </Button>
        </div>
      ),
    },
  ];

  return (
    <div className="stack-lg">
      <PageHeader
        title="Inventory & Pricing"
        subtitle="View available and reserved stock quantities, add or remove stock, edit quantities, and configure low-stock alerts."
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

      <Modal
        isOpen={Boolean(adjustTarget)}
        onClose={() => setAdjustTarget(null)}
        title={
          adjustTarget
            ? `${adjustMode === 'add' ? 'Add Stock' : 'Remove Stock'} — ${adjustTarget.name}`
            : 'Adjust Stock'
        }
      >
        <form className="stack-md" onSubmit={handleAdjustSave} noValidate>
          <Input
            id="inv-adjust-qty"
            label={adjustMode === 'add' ? 'Quantity to Add' : 'Quantity to Remove'}
            type="number"
            min="1"
            value={adjustQty}
            onChange={(e) => setAdjustQty(e.target.value)}
            error={adjustError}
            required
          />
          <div className="row-wrap" style={{ justifyContent: 'flex-end' }}>
            <Button variant="secondary" onClick={() => setAdjustTarget(null)}>
              Cancel
            </Button>
            <Button type="submit" variant={adjustMode === 'remove' ? 'danger' : 'primary'}>
              {adjustMode === 'add' ? 'Confirm Add' : 'Confirm Remove'}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

export default InventoryPricingPage;
