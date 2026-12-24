'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import PageHeader from '../../components/common/PageHeader';
import Card from '../../components/common/Card';
import DataTable from '../../components/common/DataTable';
import StatusBadge from '../../components/common/StatusBadge';
import Button from '../../components/common/Button';
import SearchBar from '../../components/common/SearchBar';
import Dropdown from '../../components/common/Dropdown';
import Input from '../../components/common/Input';
import Notification from '../../components/common/Notification';
import { getAccessToken } from '../../apiService/apiClient';
import { useCustomer } from '../../context/CustomerContext';

const ORDER_TYPE_OPTIONS = [
  { label: 'All Orders', value: 'all' },
  { label: 'Active Orders', value: 'active' },
  { label: 'Past Orders', value: 'past' },
];

const ACTIVE_ORDER_STATUSES = new Set([
  'placed',
  'accepted',
  'packed',
  'picked_up',
  'out_for_delivery',
  'return_requested',
  'replace_requested',
]);

function OrdersPage() {
  const { orders, refreshOrders } = useCustomer();
  const [searchQuery, setSearchQuery] = useState('');
  const [orderType, setOrderType] = useState('all');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!getAccessToken('customer')) return;
    let cancelled = false;
    setLoading(true);
    refreshOrders({
      type: orderType === 'all' ? undefined : orderType,
      q: searchQuery.trim() || undefined,
      from: fromDate || undefined,
      to: toDate || undefined,
    })
      .then((res) => {
        if (!cancelled && res?.ok === false) {
          setError(res.error || 'Unable to load orders.');
        } else if (!cancelled) {
          setError('');
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [orderType, searchQuery, fromDate, toDate, refreshOrders]);

  const filteredOrders = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    return orders.filter((order) => {
      if (orderType === 'active' && !ACTIVE_ORDER_STATUSES.has(order.status)) return false;
      if (orderType === 'past' && ACTIVE_ORDER_STATUSES.has(order.status)) return false;
      if (fromDate && order.date && order.date < fromDate) return false;
      if (toDate && order.date && order.date > toDate) return false;
      if (query) {
        const hay = `${order.id} ${order.shopName} ${order.items.map((i) => i.name).join(' ')}`.toLowerCase();
        if (!hay.includes(query)) return false;
      }
      return true;
    });
  }, [orders, orderType, searchQuery, fromDate, toDate]);

  const tableRows = filteredOrders.map((order) => ({
    ...order,
    itemsSummary: order.items.map((item) => `${item.name} (${item.quantity})`).join(', '),
  }));

  const columns = [
    { key: 'id', header: 'Order ID', sortable: true },
    { key: 'date', header: 'Date', sortable: true },
    { key: 'shopName', header: 'Shop' },
    { key: 'deliveryPartner', header: 'Delivery Partner' },
    { key: 'itemsSummary', header: 'Items' },
    { key: 'total', header: 'Total (₹)', align: 'right' },
    {
      key: 'status',
      header: 'Status',
      render: (row) => <StatusBadge status={row.status} />,
    },
    {
      key: 'actions',
      header: 'Details',
      align: 'right',
      render: (row) => (
        <Link href={`/orders/${row.id}`}>
          <Button size="sm" variant="outline">
            View Details
          </Button>
        </Link>
      ),
    },
  ];

  return (
    <div className="stack-lg">
      <PageHeader
        title="My Orders"
        subtitle="Track per-shop order status, delivery partners, returns/replacements, and product ratings."
      />

      <Card>
        <div className="catalog-filter-grid">
          <SearchBar
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            onClear={() => setSearchQuery('')}
            placeholder="Search by order ID, shop, or item..."
            ariaLabel="Search orders"
          />

          <Dropdown
            id="orders-type-filter"
            label="Order Filter"
            options={ORDER_TYPE_OPTIONS}
            value={orderType}
            onChange={(e) => setOrderType(e.target.value)}
          />

          <Input
            id="orders-from-date"
            label="From Date"
            type="date"
            value={fromDate}
            onChange={(e) => setFromDate(e.target.value)}
          />

          <Input
            id="orders-to-date"
            label="To Date"
            type="date"
            value={toDate}
            onChange={(e) => setToDate(e.target.value)}
          />
        </div>
      </Card>

      {error && (
        <Notification variant="warning" message={error} onDismiss={() => setError('')} />
      )}

      <DataTable
        columns={columns}
        data={tableRows}
        ariaLabel="Customer order history"
        emptyMessage={loading ? 'Loading orders...' : 'No matching orders found.'}
      />
    </div>
  );
}

export default OrdersPage;
