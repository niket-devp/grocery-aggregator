'use client';

import { useState } from 'react';
import Link from 'next/link';
import PageHeader from '../../components/common/PageHeader';
import StatCard from '../../components/common/StatCard';
import Card from '../../components/common/Card';
import Button from '../../components/common/Button';
import StatusBadge from '../../components/common/StatusBadge';
import Notification from '../../components/common/Notification';
import EmptyState from '../../components/common/EmptyState';
import { CheckCircleIcon, ClipboardListIcon, PercentIcon, TruckIcon } from '../../components/common/Icons';
import { useDelivery } from '../../context/DeliveryContext';
import './DeliveryPanel.css';

const PICKUP_READY_STATUSES = new Set(['accepted', 'packed', 'assigned']);

function DeliveryDashboardPage() {
  const {
    partnerProfile,
    updatePartnerProfile,
    pendingRequests = [],
    assignedOrders,
    respondToDeliveryRequest,
    earningsSummary,
  } = useDelivery();
  const [feedback, setFeedback] = useState(null);

  const readyPickupCount = assignedOrders.filter((o) =>
    PICKUP_READY_STATUSES.has(o.status)
  ).length;
  const inTransitCount = assignedOrders.filter(
    (o) => o.status === 'picked_up' || o.status === 'out_for_delivery'
  ).length;
  const isAvailable = partnerProfile.availability === 'available';

  const toggleAvailability = async () => {
    const nextAvail = isAvailable ? 'offline' : 'available';
    const res = await updatePartnerProfile({ availability: nextAvail });
    if (res?.ok !== false) {
      setFeedback({
        variant: 'info',
        text: `Availability updated to ${nextAvail === 'available' ? 'Available' : 'Offline'}.`,
      });
    }
  };

  const handleRespond = async (order, action) => {
    const res = await respondToDeliveryRequest(order.assignmentId || order.id, action);
    if (res?.ok) {
      setFeedback({
        variant: 'success',
        text:
          action === 'accept'
            ? `Accepted delivery request ${order.id}.`
            : `Declined delivery request ${order.id}.`,
      });
    } else if (res?.error) {
      setFeedback({ variant: 'danger', text: res.error });
    }
  };

  return (
    <div className="stack-lg">
      <PageHeader
        title="Delivery Overview"
        subtitle={`Welcome, ${partnerProfile.name} • Zone: ${partnerProfile.city} • ${partnerProfile.vehicleType} (${partnerProfile.vehicleNumber})`}
        actions={
          <div className="row-wrap">
            <Button
              size="sm"
              variant={isAvailable ? 'outline' : 'primary'}
              onClick={toggleAvailability}
            >
              {isAvailable ? 'Go Offline' : 'Go Online'}
            </Button>
            <Link href="/delivery/orders">
              <Button size="sm">View Assigned Orders</Button>
            </Link>
          </div>
        }
      />

      <div className="grid grid-4">
        <StatCard
          label="Assigned Orders"
          value={`${assignedOrders.length}`}
          hint={`${readyPickupCount} ready for pickup`}
          icon={<ClipboardListIcon size={16} />}
        />
        <StatCard
          label="In Transit"
          value={`${inTransitCount}`}
          hint="Picked up / out for delivery"
          icon={<TruckIcon size={16} />}
        />
        <StatCard
          label="Completed Deliveries"
          value={`${earningsSummary.completedCount}`}
          hint={`Avg ₹${earningsSummary.avgPerDelivery} / delivery`}
          icon={<CheckCircleIcon size={16} />}
        />
        <StatCard
          label="Total Earnings"
          value={`₹${earningsSummary.totalEarnings.toFixed(2)}`}
          hint="Simulated payouts + tips"
          icon={<PercentIcon size={16} />}
        />
      </div>

      {feedback && (
        <Notification
          variant={feedback.variant}
          message={feedback.text}
          onDismiss={() => setFeedback(null)}
        />
      )}

      {pendingRequests.length > 0 && (
        <Card
          title="Incoming Delivery Requests"
          subtitle="Accept or reject newly assigned delivery requests from local shops."
        >
          <div className="stack-md">
            {pendingRequests.map((reqOrder) => (
              <div key={reqOrder.id} className="delivery-order-card">
                <div className="row-between">
                  <div className="row-wrap">
                    <strong>{reqOrder.id}</strong>
                    <StatusBadge status="pending" />
                  </div>
                  <span className="delivery-payout-pill">Payout ₹{reqOrder.payout}</span>
                </div>
                <div className="delivery-stops">
                  <div className="delivery-stop">
                    <span className="delivery-stop-label">Pickup Shop</span>
                    <strong>{reqOrder.shopName}</strong>
                    <span className="text-muted">{reqOrder.pickupAddress}</span>
                  </div>
                  <div className="delivery-stop">
                    <span className="delivery-stop-label">Drop-off Customer</span>
                    <strong>{reqOrder.customerName}</strong>
                    <span className="text-muted">{reqOrder.deliveryAddress}</span>
                  </div>
                </div>
                <div className="delivery-actions">
                  <Button size="sm" onClick={() => handleRespond(reqOrder, 'accept')}>
                    Accept Request
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => handleRespond(reqOrder, 'reject')}
                  >
                    Reject Request
                  </Button>
                </div>
              </div>
            ))}
          </div>
        </Card>
      )}

      <Card
        title="Active Shift Queue"
        subtitle="Quickly confirm pickups or complete active customer deliveries on mobile."
      >
        {assignedOrders.length > 0 ? (
          <div className="stack-md">
            {assignedOrders.map((order) => (
              <div key={order.id} className="delivery-order-card">
                <div className="row-between">
                  <div className="row-wrap">
                    <strong>{order.id}</strong>
                    <StatusBadge status={order.status} />
                  </div>
                  <span className="delivery-payout-pill">Payout ₹{order.payout}</span>
                </div>

                <div className="delivery-stops">
                  <div className="delivery-stop">
                    <span className="delivery-stop-label">Pickup Shop</span>
                    <strong>{order.shopName}</strong>
                    <span className="text-muted">{order.pickupAddress}</span>
                  </div>
                  <div className="delivery-stop">
                    <span className="delivery-stop-label">Drop-off Customer</span>
                    <strong>{order.customerName}</strong>
                    <span className="text-muted">{order.deliveryAddress}</span>
                  </div>
                </div>

                <div className="delivery-actions">
                  <Link href={`/delivery/orders/${order.id}`}>
                    <Button size="sm" variant="secondary">
                      Order Details
                    </Button>
                  </Link>
                  {(order.status === 'accepted' || order.status === 'packed' || order.status === 'assigned') && (
                    <Link href={`/delivery/pickup/${order.id}`}>
                      <Button size="sm">Confirm Pickup</Button>
                    </Link>
                  )}
                  {(order.status === 'picked_up' || order.status === 'out_for_delivery') && (
                    <Link href={`/delivery/complete/${order.id}`}>
                      <Button size="sm">Confirm Delivery</Button>
                    </Link>
                  )}
                </div>
              </div>
            ))}
          </div>
        ) : (
          <EmptyState
            icon="🛵"
            title="All assigned deliveries completed"
            description="Great job! Check Completed History or Earnings Dashboard for your shift summary."
            action={
              <Link href="/delivery/earnings">
                <Button variant="outline">View Earnings Dashboard</Button>
              </Link>
            }
          />
        )}
      </Card>
    </div>
  );
}

export default DeliveryDashboardPage;
