'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import PageHeader from '../../components/common/PageHeader';
import Card from '../../components/common/Card';
import Button from '../../components/common/Button';
import StatusBadge from '../../components/common/StatusBadge';
import Notification from '../../components/common/Notification';
import EmptyState from '../../components/common/EmptyState';
import { getAccessToken } from '../../apiService/apiClient';
import { useDelivery } from '../../context/DeliveryContext';
import './DeliveryPanel.css';

function DeliveryOrderDetailsPage() {
  const { orderId } = useParams() || {};
  const {
    getOrderById,
    refreshDeliveryOrders,
    respondToDeliveryRequest,
    updateAssignedOrderStatus,
  } = useDelivery();
  const [feedback, setFeedback] = useState('');

  const order = getOrderById(orderId);

  useEffect(() => {
    if (!order && getAccessToken('delivery_partner')) {
      refreshDeliveryOrders();
    }
  }, [order, refreshDeliveryOrders]);

  if (!order) {
    return (
      <EmptyState
        icon="🔍"
        title="Delivery order not found"
        description="This order may have been removed or the ID is invalid."
        action={
          <Link href="/delivery/orders">
            <Button>Back to Assigned Orders</Button>
          </Link>
        }
      />
    );
  }

  const isCompleted = order.status === 'completed';
  const payout = order.payout ?? order.earning ?? 0;

  return (
    <div className="stack-lg">
      <PageHeader
        title={`Order Details — ${order.id}`}
        subtitle={`Assigned for ${order.date} • Distance ${order.distanceKm} km`}
        actions={
          <Link href={isCompleted ? '/delivery/history' : '/delivery/orders'}>
            <Button size="sm" variant="secondary">
              Back
            </Button>
          </Link>
        }
      />

      {feedback && (
        <Notification variant="success" message={feedback} onDismiss={() => setFeedback('')} />
      )}

      <Card>
        <div className="row-between">
          <div className="row-wrap">
            <strong>Status:</strong>
            <StatusBadge status={order.status} />
          </div>
          <span className="delivery-payout-pill">Delivery Payout ₹{payout}</span>
        </div>
      </Card>

      <div className="grid grid-2">
        <Card title="Shopkeeper Pickup Details">
          <div className="stack-sm">
            <strong>{order.shopName}</strong>
            <span>Contact: {order.shopContact}</span>
            <a href={`tel:${order.shopPhone}`} className="delivery-phone-link">
              Call Shopkeeper: {order.shopPhone}
            </a>
            <p className="text-muted">{order.pickupAddress}</p>
            {order.pickedUpAt && (
              <p className="text-muted">Picked up at: {order.pickedUpAt}</p>
            )}
          </div>
        </Card>

        <Card title="Customer Delivery Details">
          <div className="stack-sm">
            <strong>{order.customerName}</strong>
            <a href={`tel:${order.customerPhone}`} className="delivery-phone-link">
              Call Customer: {order.customerPhone}
            </a>
            <p className="text-muted">{order.deliveryAddress}</p>
            {order.deliveryInstructions && (
              <p className="text-muted">Note: {order.deliveryInstructions}</p>
            )}
            {order.deliveredAt && (
              <p className="text-muted">Delivered at: {order.deliveredAt}</p>
            )}
          </div>
        </Card>
      </div>

      <div className="grid grid-2">
        <Card title="Order Items">
          <div className="stack-sm">
            {order.items.map((item) => (
              <div key={item.name} className="row-between">
                <span>{item.name}</span>
                <strong>× {item.quantity}</strong>
              </div>
            ))}
          </div>
        </Card>

        <Card title="Payment & Earnings Breakdown">
          <div className="stack-sm">
            <div className="row-between">
              <span className="text-muted">Order Payment Mode</span>
              <strong>{order.paymentMethod}</strong>
            </div>
            <div className="row-between">
              <span className="text-muted">Order Value</span>
              <strong>₹{order.orderTotal}</strong>
            </div>
            <div className="row-between">
              <span className="text-muted">Base Delivery Fee</span>
              <span>₹{order.baseFee}</span>
            </div>
            <div className="row-between">
              <span className="text-muted">Distance Incentive</span>
              <span>₹{order.distanceBonus}</span>
            </div>
            <div className="row-between">
              <span className="text-muted">Customer Tip</span>
              <span>₹{order.tip}</span>
            </div>
            <div
              className="row-between"
              style={{ paddingTop: '0.5rem', borderTop: '1px solid var(--color-border)' }}
            >
              <strong>Total Partner Earning</strong>
              <strong>₹{payout}</strong>
            </div>
          </div>
        </Card>
      </div>

      {!isCompleted && (
        <Card title="Update Order Status">
          <div className="delivery-actions">
            {order.status === 'pending_acceptance' && (
              <>
                <Button
                  onClick={async () => {
                    const res = await respondToDeliveryRequest(order.assignmentId || order.id, 'accept');
                    if (res?.ok) setFeedback(`Order ${order.id} accepted.`);
                  }}
                >
                  Accept Request
                </Button>
                <Button
                  variant="outline"
                  onClick={async () => {
                    const res = await respondToDeliveryRequest(order.assignmentId || order.id, 'reject');
                    if (res?.ok) setFeedback(`Order ${order.id} rejected.`);
                  }}
                >
                  Reject Request
                </Button>
              </>
            )}
            {(order.status === 'accepted' || order.status === 'packed' || order.status === 'assigned') && (
              <Link href={`/delivery/pickup/${order.id}`}>
                <Button>Proceed to Pickup Confirmation</Button>
              </Link>
            )}
            {order.status === 'picked_up' && (
              <Button
                variant="outline"
                onClick={() => {
                  updateAssignedOrderStatus(order.id, 'out_for_delivery');
                  setFeedback(`Order ${order.id} updated to Out for Delivery.`);
                }}
              >
                Mark Out for Delivery
              </Button>
            )}
            {(order.status === 'picked_up' || order.status === 'out_for_delivery') && (
              <Link href={`/delivery/complete/${order.id}`}>
                <Button>Proceed to Delivery Confirmation</Button>
              </Link>
            )}
          </div>
        </Card>
      )}
    </div>
  );
}

export default DeliveryOrderDetailsPage;
