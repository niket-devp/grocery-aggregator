'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter, useParams } from 'next/navigation';
import PageHeader from '../../components/common/PageHeader';
import Card from '../../components/common/Card';
import Button from '../../components/common/Button';
import Dropdown from '../../components/common/Dropdown';
import Input from '../../components/common/Input';
import StatusBadge from '../../components/common/StatusBadge';
import Notification from '../../components/common/Notification';
import EmptyState from '../../components/common/EmptyState';
import { useDelivery } from '../../context/DeliveryContext';
import './DeliveryPanel.css';

function PickupConfirmationPage() {
  const { orderId: paramOrderId } = useParams() || {};
  const router = useRouter();
  const { assignedOrders, confirmOrderPickup, updateAssignedOrderStatus } = useDelivery();

  const pickupCandidates = assignedOrders.filter(
    (o) => o.status === 'accepted' || o.status === 'packed' || o.status === 'assigned'
  );

  const [selectedId, setSelectedId] = useState(
    paramOrderId || pickupCandidates[0]?.id || assignedOrders[0]?.id || ''
  );
  const [bagSealed, setBagSealed] = useState(false);
  const [itemsVerified, setItemsVerified] = useState(false);
  const [pickupNotes, setPickupNotes] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [confirmedOrderId, setConfirmedOrderId] = useState('');

  useEffect(() => {
    if (paramOrderId) {
      setSelectedId(paramOrderId);
    } else if (!selectedId && (pickupCandidates[0]?.id || assignedOrders[0]?.id)) {
      setSelectedId(pickupCandidates[0]?.id || assignedOrders[0]?.id);
    }
  }, [paramOrderId, selectedId, pickupCandidates, assignedOrders]);

  const activeOrder = assignedOrders.find((o) => o.id === selectedId) || null;

  const handleConfirmPickup = async (event) => {
    event.preventDefault();
    if (!activeOrder) return;
    if (!itemsVerified || !bagSealed) {
      setError('Verify all grocery items and sealed bag tamper tape before confirming pickup.');
      return;
    }

    setSubmitting(true);
    try {
      const result = await confirmOrderPickup(activeOrder.id, pickupNotes);
      if (!result.ok) {
        setError(result.error);
        return;
      }

      setError('');
      setConfirmedOrderId(activeOrder.id);
    } finally {
      setSubmitting(false);
    }
  };

  if (assignedOrders.length === 0) {
    return (
      <div className="stack-lg">
        <PageHeader
          title="Pickup Confirmation"
          subtitle="Confirm parcel handover from the shopkeeper before starting delivery."
        />
        <EmptyState
          icon="🛍️"
          title="No orders pending pickup"
          description="All currently assigned orders have already been picked up or completed."
          action={
            <Link href="/delivery/orders">
              <Button>View Assigned Orders</Button>
            </Link>
          }
        />
      </div>
    );
  }

  return (
    <div className="stack-lg">
      <PageHeader
        title="Pickup Confirmation"
        subtitle="Verify items at the shopkeeper counter and confirm handover."
      />

      {confirmedOrderId && (
        <Notification
          variant="success"
          title={`Pickup Confirmed — ${confirmedOrderId}`}
          message="Order status updated to Picked Up. Head toward the customer drop-off location."
          action={
            <div className="row-wrap">
              <Button
                size="sm"
                variant="outline"
                onClick={() => {
                  if (activeOrder?.status !== 'out_for_delivery') {
                    updateAssignedOrderStatus(confirmedOrderId, 'out_for_delivery');
                  }
                  router.push(`/delivery/complete/${confirmedOrderId}`);
                }}
              >
                Start & Go to Delivery Confirmation
              </Button>
            </div>
          }
        />
      )}

      {!paramOrderId && (
        <Card>
          <Dropdown
            id="pickup-order-select"
            label="Select Assigned Order"
            options={assignedOrders.map((o) => ({
              label: `${o.id} — ${o.shopName} (${o.status.replace(/_/g, ' ')})`,
              value: o.id,
            }))}
            value={selectedId}
            onChange={(e) => {
              setSelectedId(e.target.value);
              setConfirmedOrderId('');
              setError('');
            }}
          />
        </Card>
      )}

      {activeOrder && (
        <Card
          title={`Pickup from ${activeOrder.shopName}`}
          subtitle={activeOrder.pickupAddress}
        >
          <form className="stack-md" onSubmit={handleConfirmPickup} noValidate>
            <div className="row-between">
              <span>
                Shop Contact: <strong>{activeOrder.shopContact}</strong>
              </span>
              <StatusBadge status={activeOrder.status} />
            </div>

            <div className="stack-sm section-subcard">
              <strong>Items to Verify</strong>
              {activeOrder.items.map((item) => (
                <div key={item.name} className="row-between">
                  <span>{item.name}</span>
                  <span>Qty {item.quantity}</span>
                </div>
              ))}
            </div>

            <div className="delivery-checklist">
              <label className="delivery-check-item">
                <input
                  type="checkbox"
                  checked={itemsVerified}
                  onChange={(e) => setItemsVerified(e.target.checked)}
                />
                <span>Checked all {activeOrder.items.length} items with shopkeeper</span>
              </label>
              <label className="delivery-check-item">
                <input
                  type="checkbox"
                  checked={bagSealed}
                  onChange={(e) => setBagSealed(e.target.checked)}
                />
                <span>Sealed parcel & thermal bag secured</span>
              </label>
            </div>

            <Input
              id="pickup-notes"
              label="Pickup Notes (Optional)"
              placeholder="e.g. Fragile eggs packed in separate bag"
              value={pickupNotes}
              onChange={(e) => setPickupNotes(e.target.value)}
              error={error}
            />

            <div className="delivery-actions">
              <Button
                type="submit"
                disabled={
                  submitting ||
                  activeOrder.status === 'picked_up' ||
                  activeOrder.status === 'out_for_delivery'
                }
              >
                {submitting
                  ? 'Confirming...'
                  : activeOrder.status === 'picked_up' ||
                      activeOrder.status === 'out_for_delivery'
                    ? 'Pickup Already Confirmed'
                    : 'Confirm Order Pickup'}
              </Button>
              <Link href={`/delivery/orders/${activeOrder.id}`}>
                <Button variant="secondary">Order Details</Button>
              </Link>
            </div>
          </form>
        </Card>
      )}
    </div>
  );
}

export default PickupConfirmationPage;
