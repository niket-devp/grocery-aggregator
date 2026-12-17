'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import PageHeader from '../../components/common/PageHeader';
import Card from '../../components/common/Card';
import Button from '../../components/common/Button';
import DataTable from '../../components/common/DataTable';
import StatusBadge from '../../components/common/StatusBadge';
import SearchBar from '../../components/common/SearchBar';
import Notification from '../../components/common/Notification';
import { useShopkeeper } from '../../context/ShopkeeperContext';

function CatalogAccessPage() {
  const { commonCatalog, myProducts, acceptCatalogProduct, requestCatalogPermission } =
    useShopkeeper();
  const [search, setSearch] = useState('');
  const [feedback, setFeedback] = useState(null);

  const acceptedIds = useMemo(
    () => new Set(myProducts.map((item) => item.catalogId)),
    [myProducts]
  );

  const filteredCatalog = useMemo(() => {
    const q = search.trim().toLowerCase();
    return commonCatalog.filter(
      (item) =>
        !q ||
        item.name.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q)
    );
  }, [commonCatalog, search]);

  const handleAccept = async (item) => {
    const res = await acceptCatalogProduct(item);
    if (res.ok) {
      setFeedback({ variant: 'success', text: `Added ${item.name} to My Products.` });
    } else {
      setFeedback({ variant: 'warning', text: res.error });
    }
  };

  const handleRequestPermission = async (item) => {
    const res = await requestCatalogPermission(item.id);
    if (res.ok) {
      setFeedback({
        variant: 'info',
        text: `Requested selling permission for ${item.name} from Admin.`,
      });
    } else {
      setFeedback({ variant: 'danger', text: res.error });
    }
  };

  const columns = [
    { key: 'name', header: 'Product', sortable: true },
    { key: 'category', header: 'Category' },
    { key: 'unit', header: 'Unit' },
    { key: 'mrp', header: 'MRP (₹)', align: 'right' },
    {
      key: 'accepted',
      header: 'Store Status',
      render: (row) =>
        acceptedIds.has(row.id) ? (
          <StatusBadge status="active">Accepted</StatusBadge>
        ) : (
          <StatusBadge variant="neutral">Available</StatusBadge>
        ),
    },
    {
      key: 'action',
      header: 'Action',
      align: 'right',
      render: (row) =>
        acceptedIds.has(row.id) ? (
          <Link href="/shopkeeper/my-products">
            <Button size="sm" variant="secondary">
              View in Store
            </Button>
          </Link>
        ) : (
          <div className="row-wrap" style={{ justifyContent: 'flex-end' }}>
            <Button size="sm" variant="outline" onClick={() => handleAccept(row)}>
              Accept to Store
            </Button>
            {row.permissionStatus !== 'approved' && (
              <Button
                size="sm"
                variant="secondary"
                disabled={row.permissionStatus === 'pending'}
                onClick={() => handleRequestPermission(row)}
              >
                {row.permissionStatus === 'pending' ? 'Requested' : 'Request Permission'}
              </Button>
            )}
          </div>
        ),
    },
  ];

  return (
    <div className="stack-lg">
      <PageHeader
        title="Common Product Catalog"
        subtitle="Browse products approved by Admin and accept them into your store."
        actions={
          <Link href="/shopkeeper/product-requests">
            <Button variant="outline">Request New Product</Button>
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
          <span className="field-label">Search Admin Catalog</span>
          <SearchBar
            value={search}
            onChange={setSearch}
            ariaLabel="Search common catalog"
            placeholder="Search by name or category..."
          />
        </div>
      </Card>

      <DataTable
        columns={columns}
        data={filteredCatalog}
        ariaLabel="Shopkeeper catalog access"
      />
    </div>
  );
}

export default CatalogAccessPage;
