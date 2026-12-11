import { useMemo, useState } from 'react';
import PageHeader from '../../components/common/PageHeader';
import Card from '../../components/common/Card';
import DataTable from '../../components/common/DataTable';
import StatusBadge from '../../components/common/StatusBadge';
import Dropdown from '../../components/common/Dropdown';
import Button from '../../components/common/Button';
import StatCard from '../../components/common/StatCard';
import { getStockStatus, useAdmin } from '../../context/AdminContext';

const STOCK_STATUS_OPTIONS = [
  { label: 'In Stock', value: 'in_stock' },
  { label: 'Low Stock', value: 'low_stock' },
  { label: 'Out of Stock', value: 'out_of_stock' },
];

function StockMonitorPage() {
  const { inventory, restockInventoryItem } = useAdmin();
  const [shopFilter, setShopFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');

  const shopOptions = useMemo(() => {
    const names = Array.from(new Set(inventory.map((i) => i.shopName)));
    return names.map((name) => ({ label: name, value: name }));
  }, [inventory]);

  const enriched = useMemo(
    () =>
      inventory.map((item) => ({
        ...item,
        status: getStockStatus(item.stock, item.threshold),
      })),
    [inventory]
  );

  const filtered = useMemo(
    () =>
      enriched.filter((item) => {
        const matchesShop = !shopFilter || item.shopName === shopFilter;
        const matchesStatus = !statusFilter || item.status === statusFilter;
        return matchesShop && matchesStatus;
      }),
    [enriched, shopFilter, statusFilter]
  );

  const lowOrOutCount = enriched.filter((i) => i.status !== 'in_stock').length;

  const columns = [
    { key: 'shopName', header: 'Shopkeeper', sortable: true },
    { key: 'product', header: 'Product', sortable: true },
    { key: 'price', header: 'Price (₹)', align: 'right' },
    {
      key: 'stock',
      header: 'Remaining Stock',
      align: 'right',
      sortable: true,
      render: (row) => (
        <strong
          style={{
            color:
              row.status === 'out_of_stock'
                ? 'var(--color-danger)'
                : row.status === 'low_stock'
                  ? 'var(--color-warning)'
                  : 'inherit',
          }}
        >
          {row.stock} / min {row.threshold}
        </strong>
      ),
    },
    {
      key: 'status',
      header: 'Stock Status',
      render: (row) => <StatusBadge status={row.status} />,
    },
    {
      key: 'action',
      header: 'Quick Restock',
      align: 'right',
      render: (row) => (
        <Button
          size="sm"
          variant={row.status === 'in_stock' ? 'secondary' : 'outline'}
          onClick={() => restockInventoryItem(row.id, 10)}
        >
          Restock +10
        </Button>
      ),
    },
  ];

  return (
    <div className="stack-lg">
      <PageHeader
        title="Shop-Wise Stock Monitor"
        subtitle="View products available in each shop, inspect remaining stock, and highlight low-stock items."
      />

      <div className="grid grid-3">
        <StatCard label="Tracked SKUs" value={`${inventory.length}`} hint="Across partner shops" />
        <StatCard label="Low / Out of Stock" value={`${lowOrOutCount}`} hint="Highlighted below" />
        <StatCard
          label="Healthy SKUs"
          value={`${inventory.length - lowOrOutCount}`}
          hint="Above threshold"
        />
      </div>

      <Card>
        <div className="grid grid-2">
          <Dropdown
            id="stock-shop-filter"
            label="Filter by Shopkeeper"
            placeholder="All Shopkeepers"
            options={shopOptions}
            value={shopFilter}
            onChange={(e) => setShopFilter(e.target.value)}
          />
          <Dropdown
            id="stock-status-filter"
            label="Filter by Stock Level"
            placeholder="All Levels"
            options={STOCK_STATUS_OPTIONS}
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
          />
        </div>
      </Card>

      <DataTable
        columns={columns}
        data={filtered}
        ariaLabel="Shop-wise stock monitor"
      />
    </div>
  );
}

export default StockMonitorPage;
