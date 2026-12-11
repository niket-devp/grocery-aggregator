import { useState } from 'react';
import PageHeader from '../../components/common/PageHeader';
import Card from '../../components/common/Card';
import Button from '../../components/common/Button';
import DataTable from '../../components/common/DataTable';
import StatusBadge from '../../components/common/StatusBadge';
import Modal from '../../components/common/Modal';
import Input from '../../components/common/Input';
import {
  MOCK_MASTER_PRODUCTS,
  MOCK_PERMISSION_REQUESTS,
} from '../../data/mockData';

const PRODUCT_COLUMNS = [
  { key: 'name', header: 'Product', sortable: true },
  { key: 'category', header: 'Category' },
  { key: 'unit', header: 'Unit' },
  { key: 'mrp', header: 'MRP (₹)', align: 'right' },
  {
    key: 'status',
    header: 'Status',
    render: (row) => <StatusBadge status={row.status} />,
  },
];

const REQUEST_COLUMNS = [
  { key: 'shopName', header: 'Shopkeeper' },
  { key: 'productName', header: 'Requested Product' },
  {
    key: 'status',
    header: 'Request Status',
    render: (row) => <StatusBadge status={row.status} />,
  },
];

function MasterProductsPage() {
  const [isModalOpen, setIsModalOpen] = useState(false);

  return (
    <div className="stack-lg">
      <PageHeader
        title="Master Product Catalog"
        subtitle="Add, update, and remove common products, and review shopkeeper permission requests."
        actions={<Button onClick={() => setIsModalOpen(true)}>Add Product</Button>}
      />

      <div className="grid grid-2">
        <Card
          title="Common Product List"
          subtitle="Central catalog items available for shopkeepers to accept."
        >
          <DataTable
            columns={PRODUCT_COLUMNS}
            data={MOCK_MASTER_PRODUCTS}
            ariaLabel="Master products table"
          />
        </Card>
        <Card
          title="Selling Permission Requests"
          subtitle="Pending requests from shopkeepers wanting to sell restricted/new items."
        >
          <DataTable
            columns={REQUEST_COLUMNS}
            data={MOCK_PERMISSION_REQUESTS}
            ariaLabel="Permission requests table"
          />
        </Card>
      </div>

      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title="Add Master Product"
        footer={
          <>
            <Button variant="secondary" onClick={() => setIsModalOpen(false)}>
              Cancel
            </Button>
            <Button onClick={() => setIsModalOpen(false)}>Save Product</Button>
          </>
        }
      >
        <div className="stack-md">
          <Input label="Product Name" placeholder="Fresh Cow Milk" />
          <Input label="Unit / Weight" placeholder="1 L" />
          <Input label="MRP (₹)" type="number" placeholder="72" />
        </div>
      </Modal>
    </div>
  );
}

export default MasterProductsPage;
