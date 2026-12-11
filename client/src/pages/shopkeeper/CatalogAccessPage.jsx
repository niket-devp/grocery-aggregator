import PageHeader from '../../components/common/PageHeader';
import Button from '../../components/common/Button';
import DataTable from '../../components/common/DataTable';
import StatusBadge from '../../components/common/StatusBadge';
import { MOCK_SHOPKEEPER_CATALOG } from '../../data/mockData';

const CATALOG_COLUMNS = [
  { key: 'name', header: 'Product', sortable: true },
  { key: 'category', header: 'Category' },
  { key: 'mrp', header: 'MRP (₹)', align: 'right' },
  {
    key: 'access',
    header: 'Permission',
    render: (row) => <StatusBadge status={row.access} />,
  },
  {
    key: 'action',
    header: 'Action',
    align: 'right',
    render: (row) => (
      <Button size="sm" variant="outline">
        {row.access === 'approved' ? 'Accept to Store' : 'Request Permission'}
      </Button>
    ),
  },
];

function CatalogAccessPage() {
  return (
    <div className="stack-lg">
      <PageHeader
        title="Common Product Catalog"
        subtitle="Accept products from Admin's common list or request permission to sell restricted items."
        actions={<Button variant="outline">Request Selling Permission</Button>}
      />

      <DataTable
        columns={CATALOG_COLUMNS}
        data={MOCK_SHOPKEEPER_CATALOG}
        ariaLabel="Shopkeeper catalog access"
      />
    </div>
  );
}

export default CatalogAccessPage;
