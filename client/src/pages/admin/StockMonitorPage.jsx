import { useState } from 'react';
import PageHeader from '../../components/common/PageHeader';
import DataTable from '../../components/common/DataTable';
import StatusBadge from '../../components/common/StatusBadge';
import Pagination from '../../components/common/Pagination';
import { MOCK_SHOP_STOCK } from '../../data/mockData';

const STOCK_COLUMNS = [
  { key: 'shopName', header: 'Shopkeeper', sortable: true },
  { key: 'product', header: 'Product', sortable: true },
  { key: 'stock', header: 'Units', align: 'right', sortable: true },
  {
    key: 'status',
    header: 'Stock Status',
    render: (row) => <StatusBadge status={row.status} />,
  },
];

function StockMonitorPage() {
  const [page, setPage] = useState(1);

  return (
    <div className="stack-lg">
      <PageHeader
        title="Shop-Wise Stock Monitor"
        subtitle="Track product inventory levels across every shopkeeper and resolve low-stock warnings."
      />

      <DataTable
        columns={STOCK_COLUMNS}
        data={MOCK_SHOP_STOCK}
        ariaLabel="Shop-wise stock monitor"
      />

      <Pagination
        currentPage={page}
        totalPages={1}
        totalItems={MOCK_SHOP_STOCK.length}
        onPageChange={setPage}
      />
    </div>
  );
}

export default StockMonitorPage;
