'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import PageHeader from '../../components/common/PageHeader';
import Card from '../../components/common/Card';
import Button from '../../components/common/Button';
import DataTable from '../../components/common/DataTable';
import StatusBadge from '../../components/common/StatusBadge';
import SearchBar from '../../components/common/SearchBar';
import { getShopItemStockStatus, useShopkeeper } from '../../context/ShopkeeperContext';

function MyProductsPage() {
  const { myProducts } = useShopkeeper();
  const [search, setSearch] = useState('');

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return myProducts.filter(
      (item) =>
        !q ||
        item.name.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q)
    );
  }, [myProducts, search]);

  const columns = [
    { key: 'name', header: 'Product', sortable: true },
    { key: 'category', header: 'Category' },
    { key: 'unit', header: 'Unit' },
    { key: 'sellingPrice', header: 'Price (₹)', align: 'right', sortable: true },
    { key: 'discountPercent', header: 'Discount (%)', align: 'right' },
    { key: 'stock', header: 'Available Stock', align: 'right', sortable: true },
    {
      key: 'status',
      header: 'Stock Status',
      render: (row) => (
        <StatusBadge status={getShopItemStockStatus(row.stock, row.threshold)} />
      ),
    },
    {
      key: 'actions',
      header: 'Manage',
      align: 'right',
      render: () => (
        <div className="row-wrap" style={{ justifyContent: 'flex-end' }}>
          <Link href="/shopkeeper/pricing">
            <Button size="sm" variant="outline">
              Price
            </Button>
          </Link>
          <Link href="/shopkeeper/inventory">
            <Button size="sm" variant="secondary">
              Stock
            </Button>
          </Link>
        </div>
      ),
    },
  ];

  return (
    <div className="stack-lg">
      <PageHeader
        title="My Products"
        subtitle="Products currently listed in your shop from Admin's common catalog."
        actions={
          <Link href="/shopkeeper/catalog">
            <Button>Accept More Products</Button>
          </Link>
        }
      />

      <Card>
        <div className="field">
          <span className="field-label">Search My Products</span>
          <SearchBar
            value={search}
            onChange={setSearch}
            ariaLabel="Search my products"
            placeholder="Search store items..."
          />
        </div>
      </Card>

      <DataTable
        columns={columns}
        data={filtered}
        ariaLabel="Shopkeeper my products"
      />
    </div>
  );
}

export default MyProductsPage;
