'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import PageHeader from '../../components/common/PageHeader';
import Card from '../../components/common/Card';
import SearchBar from '../../components/common/SearchBar';
import StatusBadge from '../../components/common/StatusBadge';
import Button from '../../components/common/Button';
import EmptyState from '../../components/common/EmptyState';
import { useDelivery } from '../../context/DeliveryContext';
import './DeliveryPanel.css';

function CompletedHistoryPage() {
  const { completedOrders } = useDelivery();
  const [search, setSearch] = useState('');

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return completedOrders;
    return completedOrders.filter(
      (o) =>
        o.id.toLowerCase().includes(q) ||
        o.shopName.toLowerCase().includes(q) ||
        o.customerName.toLowerCase().includes(q) ||
        o.route.toLowerCase().includes(q)
    );
  }, [completedOrders, search]);

  return (
    <div className="stack-lg">
      <PageHeader
        title="Completed Order History"
        subtitle="Browse all delivered grocery orders with pickup, drop-off, and route history."
      />

      <Card>
        <div className="field">
          <span className="field-label">Search Order History</span>
          <SearchBar
            value={search}
            onChange={setSearch}
            ariaLabel="Search completed order history"
            placeholder="Search order ID, shop, or customer..."
          />
        </div>
      </Card>

      {filtered.length > 0 ? (
        <div className="stack-md">
          {filtered.map((order) => (
            <div key={order.id} className="delivery-order-card">
              <div className="row-between">
                <div className="row-wrap">
                  <strong>{order.id}</strong>
                  <StatusBadge status={order.status} />
                  <span className="text-muted">• {order.date}</span>
                </div>
                <span className="delivery-payout-pill">Earned ₹{order.earning}</span>
              </div>

              <p>
                <strong>Route:</strong> {order.route} ({order.distanceKm} km)
              </p>

              <div className="delivery-stops">
                <div className="delivery-stop">
                  <span className="delivery-stop-label">Picked Up</span>
                  <strong>{order.shopName}</strong>
                  <span className="text-muted">At {order.pickedUpAt}</span>
                </div>
                <div className="delivery-stop">
                  <span className="delivery-stop-label">Delivered</span>
                  <strong>{order.customerName}</strong>
                  <span className="text-muted">At {order.deliveredAt}</span>
                </div>
              </div>

              <div className="row-between">
                <span className="text-muted">
                  {order.items.length} items • {order.paymentMethod}
                </span>
                <Link href={`/delivery/orders/${order.id}`}>
                  <Button size="sm" variant="secondary">
                    View Details
                  </Button>
                </Link>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <EmptyState
          icon="🗂️"
          title="No matching completed deliveries"
          description="No completed order records matched your search."
          action={
            search && (
              <Button variant="outline" onClick={() => setSearch('')}>
                Clear Search
              </Button>
            )
          }
        />
      )}
    </div>
  );
}

export default CompletedHistoryPage;
