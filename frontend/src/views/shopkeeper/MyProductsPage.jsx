'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import PageHeader from '../../components/common/PageHeader';
import Card from '../../components/common/Card';
import Button from '../../components/common/Button';
import DataTable from '../../components/common/DataTable';
import StatusBadge from '../../components/common/StatusBadge';
import SearchBar from '../../components/common/SearchBar';
import ConfirmDialog from '../../components/common/ConfirmDialog';
import Notification from '../../components/common/Notification';
import { getShopItemStockStatus, useShopkeeper } from '../../context/ShopkeeperContext';

function MyProductsPage() {
  const { myProducts, removeMyProduct } = useShopkeeper();
  const [search, setSearch] = useState('');
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [feedback, setFeedback] = useState(null);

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
      render: (row) => (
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
          <Button size="sm" variant="ghost" onClick={() => setDeleteTarget(row)}>
            Remove
          </Button>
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

      {feedback && (
        <Notification
          variant={feedback.variant}
          message={feedback.text}
          onDismiss={() => setFeedback(null)}
        />
      )}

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

      <ConfirmDialog
        isOpen={Boolean(deleteTarget)}
        title="Remove Product from Store"
        message={
          deleteTarget
            ? `Remove ${deleteTarget.name} from your shop listings?`
            : ''
        }
        confirmLabel="Remove"
        onCancel={() => setDeleteTarget(null)}
        onConfirm={async () => {
          const target = deleteTarget;
          setDeleteTarget(null);
          const res = await removeMyProduct(target.id);
          if (res?.ok === false) {
            setFeedback({ variant: 'danger', text: res.error || 'Could not remove product.' });
          } else {
            setFeedback({ variant: 'success', text: `Removed ${target.name} from My Products.` });
          }
        }}
      />
    </div>
  );
}

export default MyProductsPage;
