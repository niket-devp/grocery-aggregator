import { useState } from 'react';
import PageHeader from '../../components/common/PageHeader';
import Card from '../../components/common/Card';
import DataTable from '../../components/common/DataTable';
import Button from '../../components/common/Button';
import Modal from '../../components/common/Modal';
import Input from '../../components/common/Input';
import Notification from '../../components/common/Notification';
import { useShopkeeper } from '../../context/ShopkeeperContext';

function PriceDiscountPage() {
  const { myProducts, updateProductPricing } = useShopkeeper();

  const [editingItem, setEditingItem] = useState(null);
  const [sellingPrice, setSellingPrice] = useState('');
  const [discountPercent, setDiscountPercent] = useState('');
  const [error, setError] = useState('');
  const [feedback, setFeedback] = useState('');

  const openModal = (item) => {
    setEditingItem(item);
    setSellingPrice(String(item.sellingPrice));
    setDiscountPercent(String(item.discountPercent));
    setError('');
  };

  const handleSave = (event) => {
    event.preventDefault();
    if (!editingItem) return;

    const result = updateProductPricing({
      productId: editingItem.id,
      sellingPrice,
      discountPercent,
    });
    if (!result.ok) {
      setError(result.error);
      return;
    }

    setFeedback(`Updated price and discount for ${editingItem.name}.`);
    setEditingItem(null);
  };

  const columns = [
    { key: 'name', header: 'Product', sortable: true },
    { key: 'mrp', header: 'MRP (₹)', align: 'right' },
    { key: 'sellingPrice', header: 'Selling Price (₹)', align: 'right', sortable: true },
    { key: 'discountPercent', header: 'Discount (%)', align: 'right' },
    {
      key: 'action',
      header: 'Update',
      align: 'right',
      render: (row) => (
        <Button size="sm" variant="outline" onClick={() => openModal(row)}>
          Update Price & Discount
        </Button>
      ),
    },
  ];

  return (
    <div className="stack-lg">
      <PageHeader
        title="Price & Discount Management"
        subtitle="Adjust selling prices (within MRP) and promotional discount percentages."
      />

      {feedback && (
        <Notification variant="success" message={feedback} onDismiss={() => setFeedback('')} />
      )}

      <Card title="Store Pricing Table">
        <DataTable
          columns={columns}
          data={myProducts}
          ariaLabel="Shopkeeper pricing table"
        />
      </Card>

      <Modal
        isOpen={Boolean(editingItem)}
        onClose={() => setEditingItem(null)}
        title={editingItem ? `Update Pricing — ${editingItem.name}` : 'Update Pricing'}
      >
        <form className="stack-md" onSubmit={handleSave} noValidate>
          <Input
            id="sp-edit-price"
            label={`Selling Price (₹) (MRP ₹${editingItem?.mrp ?? 0})`}
            type="number"
            value={sellingPrice}
            onChange={(e) => setSellingPrice(e.target.value)}
            required
          />
          <Input
            id="sp-edit-discount"
            label="Discount (%)"
            type="number"
            value={discountPercent}
            onChange={(e) => setDiscountPercent(e.target.value)}
            error={error}
            required
          />
          <div className="row-wrap" style={{ justifyContent: 'flex-end' }}>
            <Button variant="secondary" onClick={() => setEditingItem(null)}>
              Cancel
            </Button>
            <Button type="submit">Save Pricing</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

export default PriceDiscountPage;
