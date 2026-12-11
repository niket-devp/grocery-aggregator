import { useState } from 'react';
import PageHeader from '../../components/common/PageHeader';
import Card from '../../components/common/Card';
import Input from '../../components/common/Input';
import Dropdown from '../../components/common/Dropdown';
import Button from '../../components/common/Button';
import DataTable from '../../components/common/DataTable';
import StatusBadge from '../../components/common/StatusBadge';
import Notification from '../../components/common/Notification';
import { useShopkeeper } from '../../context/ShopkeeperContext';

const CATEGORY_OPTIONS = [
  { label: 'Dairy & Bakery', value: 'Dairy & Bakery' },
  { label: 'Fruits & Veg', value: 'Fruits & Veg' },
  { label: 'Staples & Grains', value: 'Staples & Grains' },
  { label: 'Beverages', value: 'Beverages' },
];

function ProductRequestPage() {
  const { productRequests, submitProductRequest } = useShopkeeper();

  const [productName, setProductName] = useState('');
  const [category, setCategory] = useState('Dairy & Bakery');
  const [unit, setUnit] = useState('');
  const [proposedMrp, setProposedMrp] = useState('');
  const [notes, setNotes] = useState('');
  const [error, setError] = useState('');
  const [feedback, setFeedback] = useState('');

  const handleSubmit = (event) => {
    event.preventDefault();
    if (!productName.trim() || !unit.trim() || Number(proposedMrp) <= 0) {
      setError('Enter product name, unit, and a valid positive MRP.');
      return;
    }

    setError('');
    submitProductRequest({ productName, category, unit, proposedMrp, notes });
    setFeedback(`Product request for "${productName.trim()}" submitted to Admin.`);
    setProductName('');
    setUnit('');
    setProposedMrp('');
    setNotes('');
  };

  const columns = [
    { key: 'productName', header: 'Product Name', sortable: true },
    { key: 'category', header: 'Category' },
    { key: 'unit', header: 'Unit' },
    { key: 'proposedMrp', header: 'Proposed MRP (₹)', align: 'right' },
    { key: 'submittedAt', header: 'Submitted' },
    {
      key: 'status',
      header: 'Status',
      render: (row) => <StatusBadge status={row.status} />,
    },
  ];

  return (
    <div className="stack-lg">
      <PageHeader
        title="Product Requests"
        subtitle="Request Admin permission to add new or restricted grocery products."
      />

      {feedback && (
        <Notification variant="success" message={feedback} onDismiss={() => setFeedback('')} />
      )}

      <Card title="Submit New Product Request">
        <form className="grid grid-2" onSubmit={handleSubmit} noValidate>
          <Input
            id="req-prod-name"
            label="Product Name"
            placeholder="A2 Desi Ghee"
            value={productName}
            onChange={(e) => setProductName(e.target.value)}
            required
          />
          <Dropdown
            id="req-prod-category"
            label="Category"
            options={CATEGORY_OPTIONS}
            value={category}
            onChange={(e) => setCategory(e.target.value)}
          />
          <Input
            id="req-prod-unit"
            label="Unit / Weight"
            placeholder="500 ml"
            value={unit}
            onChange={(e) => setUnit(e.target.value)}
            required
          />
          <Input
            id="req-prod-mrp"
            label="Proposed MRP (₹)"
            type="number"
            placeholder="650"
            value={proposedMrp}
            onChange={(e) => setProposedMrp(e.target.value)}
            error={error}
            required
          />
          <Input
            id="req-prod-notes"
            label="Notes for Admin"
            placeholder="Why this item is needed in your area"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
          />
          <div className="field" style={{ justifyContent: 'flex-end' }}>
            <Button type="submit">Submit Product Request</Button>
          </div>
        </form>
      </Card>

      <DataTable
        columns={columns}
        data={productRequests}
        ariaLabel="Submitted product requests"
      />
    </div>
  );
}

export default ProductRequestPage;
