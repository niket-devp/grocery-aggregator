'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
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

const PROOF_OPTIONS = [
  { label: 'Handed directly to customer', value: 'Handed directly to customer' },
  { label: 'Left at doorstep as instructed', value: 'Left at doorstep as instructed' },
  { label: 'Handed to apartment security', value: 'Handed to apartment security' },
];

function DeliveryConfirmationPage() {
  const { orderId: paramOrderId } = useParams() || {};
  const { assignedOrders, confirmOrderDelivery, updateAssignedOrderStatus } = useDelivery();

  const [selectedId, setSelectedId] = useState(paramOrderId || assignedOrders[0]?.id || '');
  const [proofType, setProofType] = useState(PROOF_OPTIONS[0].value);
  const [proofNote, setProofNote] = useState('');
  const [codCollected, setCodCollected] = useState(false);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [completedInfo, setCompletedInfo] = useState(null);

  useEffect(() => {
    if (paramOrderId) {
      setSelectedId(paramOrderId);
    } else if (!selectedId && assignedOrders[0]?.id) {
      setSelectedId(assignedOrders[0].id);
    }
  }, [paramOrderId, selectedId, assignedOrders]);

  const activeOrder = assignedOrders.find((o) => o.id === selectedId) || null;

  const handleCompleteDelivery = async (event) => {
    event.preventDefault();
    if (!activeOrder) return;

    setSubmitting(true);
    try {
      const result = await confirmOrderDelivery(activeOrder.id, {
        proofNote: `${proofType}${proofNote ? ` — ${proofNote}` : ''}`,
        codCollected: activeOrder.codAmount > 0 ? codCollected : true,
      });

      if (!result.ok) {
        setError(result.error);
        return;
      }

      setError('');
      setCompletedInfo(result.completedOrder);
      setCodCollected(false);
      setProofNote('');
    } finally {
      setSubmitting(false);
    }
  };

  if (completedInfo) {
    return (
      <div className="stack-lg">
        <PageHeader
          title="Delivery Confirmation"
          subtitle="Delivery completed and simulated earning credited."
        />
        <Notification
          variant="success"
          title={`Order ${completedInfo.id} Delivered!`}
          message={`Delivered to ${completedInfo.customerName} at ${completedInfo.deliveredAt}. Simulated earning ₹${completedInfo.earning} added to your Earnings Dashboard.`}
        />
        <Card title="Completion Summary">
          <div className="stack-sm">
            <div className="row-between">
              <span className="text-muted">Route</span>
              <strong>{completedInfo.route}</strong>
            </div>
            <div className="row-between">
              <span className="text-muted">Proof</span>
              <strong>{completedInfo.proofNote}</strong>
            </div>
            <div className="row-between">
              <span className="text-muted">Payout Earned</span>
              <strong>₹{completedInfo.earning}</strong>
            </div>
            <div className="delivery-actions" style={{ paddingTop: '0.5rem' }}>
              <Link href="/delivery/earnings">
                <Button>View Earnings Dashboard</Button>
              </Link>
              <Link href="/delivery/history">
                <Button variant="secondary">Completed History</Button>
              </Link>
            </div>
          </div>
        </Card>
      </div>
    );
  }

  if (assignedOrders.length === 0) {
    return (
      <div className="stack-lg">
        <PageHeader
          title="Delivery Confirmation"
          subtitle="Verify customer handover and mark deliveries complete."
        />
        <EmptyState
          icon="✅"
          title="No active deliveries to complete"
          description="Check Completed History to inspect past deliveries."
          action={
            <Link href="/delivery/history">
              <Button variant="outline">View Completed History</Button>
            </Link>
          }
        />
      </div>
    );
  }

  return (
    <div className="stack-lg">
      <PageHeader
        title="Delivery Confirmation"
        subtitle="Verify customer drop-off details, collect COD if applicable, and complete delivery."
      />

      {!paramOrderId && (
        <Card>
          <Dropdown
            id="confirm-order-select"
            label="Select Active Delivery"
            options={assignedOrders.map((o) => ({
              label: `${o.id} — ${o.customerName} (${o.status.replace(/_/g, ' ')})`,
              value: o.id,
            }))}
            value={selectedId}
            onChange={(e) => {
              setSelectedId(e.target.value);
              setError('');
              setCodCollected(false);
            }}
          />
        </Card>
      )}

      {activeOrder && (
        <Card
          title={`Deliver to ${activeOrder.customerName}`}
          subtitle={activeOrder.deliveryAddress}
        >
          <form className="stack-md" onSubmit={handleCompleteDelivery} noValidate>
            <div className="row-between">
              <a href={`tel:${activeOrder.customerPhone}`} className="delivery-phone-link">
                Call Customer: {activeOrder.customerPhone}
              </a>
              <StatusBadge status={activeOrder.status} />
            </div>

            {activeOrder.deliveryInstructions && (
              <Notification
                variant="info"
                title="Customer Instructions"
                message={activeOrder.deliveryInstructions}
              />
            )}

            {activeOrder.codAmount > 0 && (
              <label className="delivery-check-item">
                <input
                  type="checkbox"
                  checked={codCollected}
                  onChange={(e) => setCodCollected(e.target.checked)}
                />
                <span>
                  Collected Cash on Delivery: <strong>₹{activeOrder.codAmount}</strong>
                </span>
              </label>
            )}

            <Dropdown
              id="delivery-proof-type"
              label="Delivery Handover Method"
              options={PROOF_OPTIONS}
              value={proofType}
              onChange={(e) => setProofType(e.target.value)}
            />

            <Input
              id="delivery-proof-note"
              label="Handover Remarks (Optional)"
              placeholder="e.g. Received by family member at gate"
              value={proofNote}
              onChange={(e) => setProofNote(e.target.value)}
              error={error}
            />

            <div className="delivery-actions">
              {activeOrder.status === 'picked_up' && (
                <Button
                  variant="outline"
                  onClick={() => updateAssignedOrderStatus(activeOrder.id, 'out_for_delivery')}
                >
                  Mark Out for Delivery
                </Button>
              )}
              <Button type="submit" disabled={submitting}>
                {submitting ? 'Completing...' : 'Confirm Delivery & Complete Order'}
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

export default DeliveryConfirmationPage;
