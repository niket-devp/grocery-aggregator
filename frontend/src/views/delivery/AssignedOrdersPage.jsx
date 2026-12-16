'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import PageHeader from '../../components/common/PageHeader';
import Card from '../../components/common/Card';
import Dropdown from '../../components/common/Dropdown';
import StatusBadge from '../../components/common/StatusBadge';
import Button from '../../components/common/Button';
import Notification from '../../components/common/Notification';
import EmptyState from '../../components/common/EmptyState';
import { useDelivery } from '../../context/DeliveryContext';
import './DeliveryPanel.css';

const STATUS_FILTER_OPTIONS = [
  { label: 'Ready for Pickup', value: 'pickup_ready' },
  { label: 'Picked Up / In Transit', value: 'in_transit' },
];

function AssignedOrdersPage() {
  const { assignedOrders, updateAssignedOrderStatus } = useDelivery();
  const [statusFilter, setStatusFilter] = useState('');
  const [feedback, setFeedback] = useState('');

  const filteredOrders = useMemo(() => {
    if (!statusFilter) return assignedOrders;
    if (statusFilter === 'pickup_ready') {
      return assignedOrders.filter((o) => o.status === 'accepted' || o.status === 'packed');
    }
    return assignedOrders.filter(
      (o) => o.status === 'picked_up' || o.status === 'out_for_delivery'
    );
  }, [assignedOrders, statusFilter]);

  const handleMarkOutForDelivery = (orderId) => {
    const res = updateAssignedOrderStatus(orderId, 'out_for_delivery');
    if (res.ok) {
      setFeedback(`Order ${orderId} marked Out for Delivery.`);
    }
  };

  return (
    <div className="stack-lg">
      <PageHeader
        title="Assigned Orders"
        subtitle="Inspect shopkeeper pickup & customer drop-off details, confirm pickups, and update live delivery status."
      />

      {feedback && (
        <Notification variant="success" message={feedback} onDismiss={() => setFeedback('')} />
      )}

      <Card>
        <div className="grid grid-2">
          <Dropdown
            id="assigned-orders-filter"
            label="Filter Active Deliveries"
            placeholder="All Assigned Orders"
            options={STATUS_FILTER_OPTIONS}
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
          />
        </div>
      </Card>

      {filteredOrders.length > 0 ? (
        <div className="stack-md">
          {filteredOrders.map((order) => (
            <div key={order.id} className="delivery-order-card">
              <div className="row-between">
                <div className="row-wrap">
                  <strong>{order.id}</strong>
                  <StatusBadge status={order.status} />
                  <span className="text-muted">• {order.assignedBy}</span>
                </div>
                <span className="delivery-payout-pill">
                  Earning ₹{order.payout} ({order.distanceKm} km)
                </span>
              </div>

              <div className="delivery-stops">
                <div className="delivery-stop">
                  <span className="delivery-stop-label">Shopkeeper Pickup</span>
                  <strong>{order.shopName}</strong>
                  <span>{order.shopContact}</span>
                  <a href={`tel:${order.shopPhone}`} className="delivery-phone-link">
                    {order.shopPhone}
                  </a>
                  <span className="text-muted">{order.pickupAddress}</span>
                </div>

                <div className="delivery-stop">
                  <span className="delivery-stop-label">Customer Delivery</span>
                  <strong>{order.customerName}</strong>
                  <a href={`tel:${order.customerPhone}`} className="delivery-phone-link">
                    {order.customerPhone}
                  </a>
                  <span className="text-muted">{order.deliveryAddress}</span>
                </div>
              </div>

              <div className="row-between">
                <span className="text-muted">
                  {order.items.length} items • {order.paymentMethod}
                  {order.codAmount > 0 ? ` (Collect ₹${order.codAmount})` : ''}
                </span>

                <div className="delivery-actions">
                  <Link href={`/delivery/orders/${order.id}`}>
                    <Button size="sm" variant="secondary">
                      View Details
                    </Button>
                  </Link>
                  {(order.status === 'accepted' || order.status === 'packed') && (
                    <Link href={`/delivery/pickup/${order.id}`}>
                      <Button size="sm">Confirm Pickup</Button>
                    </Link>
                  )}
                  {order.status === 'picked_up' && (
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => handleMarkOutForDelivery(order.id)}
                    >
                      Start Delivery
                    </Button>
                  )}
                  {(order.status === 'picked_up' || order.status === 'out_for_delivery') && (
                    <Link href={`/delivery/complete/${order.id}`}>
                      <Button size="sm">Confirm Delivery</Button>
                    </Link>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <EmptyState
          icon="📦"
          title="No assigned orders match this filter"
          description="Try viewing all assigned orders or check your completed delivery history."
          action={
            statusFilter && (
              <Button variant="outline" onClick={() => setStatusFilter('')}>
                Show All Assigned
              </Button>
            )
          }
        />
      )}
    </div>
  );
}

export default AssignedOrdersPage;
