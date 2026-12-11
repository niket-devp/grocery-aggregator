import PageHeader from '../../components/common/PageHeader';
import DataTable from '../../components/common/DataTable';
import StatusBadge from '../../components/common/StatusBadge';
import Button from '../../components/common/Button';
import { MOCK_SHOPKEEPER_INVENTORY } from '../../data/mockData';

const INVENTORY_COLUMNS = [
  { key: 'name', header: 'Product', sortable: true },
  { key: 'price', header: 'Selling Price (₹)', align: 'right', sortable: true },
  { key: 'discount', header: 'Discount (%)', align: 'right' },
  { key: 'stock', header: 'Stock', align: 'right', sortable: true },
  {
    key: 'status',
    header: 'Status',
    render: (row) => <StatusBadge status={row.status} />,
  },
  {
    key: 'action',
    header: 'Manage',
    align: 'right',
    render: () => (
      <Button size="sm" variant="secondary">
        Edit Price / Stock
      </Button>
    ),
  },
];

function InventoryPricingPage() {
  return (
    <div className="stack-lg">
      <PageHeader
        title="Inventory & Pricing"
        subtitle="Update selling price, discount percentage, and available stock for your accepted products."
      />

      <DataTable
        columns={INVENTORY_COLUMNS}
        data={MOCK_SHOPKEEPER_INVENTORY}
        ariaLabel="Shopkeeper inventory and pricing"
      />
    </div>
  );
}

export default InventoryPricingPage;
