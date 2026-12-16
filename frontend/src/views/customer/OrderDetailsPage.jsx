'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import PageHeader from '../../components/common/PageHeader';
import Card from '../../components/common/Card';
import Button from '../../components/common/Button';
import StatusBadge from '../../components/common/StatusBadge';
import Modal from '../../components/common/Modal';
import Input from '../../components/common/Input';
import Dropdown from '../../components/common/Dropdown';
import RatingStars from '../../components/common/RatingStars';
import Notification from '../../components/common/Notification';
import EmptyState from '../../components/common/EmptyState';
import OrderStatusStepper from '../../components/domain/OrderStatusStepper';
import { useCustomer } from '../../context/CustomerContext';

const RESOLUTION_REASONS = [
  { label: 'Damaged or broken packaging', value: 'Damaged or broken packaging' },
  { label: 'Expired or quality issue', value: 'Expired or quality issue' },
  { label: 'Wrong item delivered', value: 'Wrong item delivered' },
  { label: 'Missing item in parcel', value: 'Missing item in parcel' },
];

const TERMINAL_STATUSES = new Set(['returned', 'replaced']);

function OrderDetailsPage() {
  const { orderId } = useParams() || {};
  const {
    getOrderById,
    advanceOrderStatus,
    requestOrderResolution,
    requestProductResolution,
    advanceProductResolution,
    submitProductRating,
  } = useCustomer();
  const order = getOrderById(orderId);

  const [ratingItem, setRatingItem] = useState(null);
  const [stars, setStars] = useState(5);
  const [comment, setComment] = useState('');

  // { type: 'return' | 'replace', productId?: string, productName?: string }
  const [resolutionTarget, setResolutionTarget] = useState(null);
  const [resolutionReason, setResolutionReason] = useState(RESOLUTION_REASONS[0].value);
  const [resolutionNote, setResolutionNote] = useState('');

  const [feedback, setFeedback] = useState(null);

  if (!order) {
    return (
      <EmptyState
        title="Order not found"
        description="The requested order does not exist in your order history."
        action={
          <Link href="/orders">
            <Button>Back to My Orders</Button>
          </Link>
        }
      />
    );
  }

  const isDelivered = order.status === 'delivered';
  const canRateOrder =
    isDelivered ||
    order.status.startsWith('return') ||
    order.status.startsWith('replace');
  const canAdvance = !isDelivered && !TERMINAL_STATUSES.has(order.status);

  const handleSubmitRating = (event) => {
    event.preventDefault();
    if (!ratingItem) return;

    const result = submitProductRating({
      productId: ratingItem.productId,
      rating: stars,
      comment,
    });

    if (result.ok) {
      setFeedback({
        variant: 'success',
        text: `Rating saved for ${ratingItem.name}.`,
      });
      setRatingItem(null);
      setComment('');
    } else {
      setFeedback({ variant: 'warning', text: result.error });
    }
  };

  const handleResolutionSubmit = (event) => {
    event.preventDefault();
    if (!resolutionTarget) return;

    const { type, productId, productName } = resolutionTarget;
    const result = productId
      ? requestProductResolution({
          orderId: order.id,
          productId,
          type,
          reason: resolutionReason,
          note: resolutionNote,
        })
      : requestOrderResolution({
          orderId: order.id,
          type,
          reason: resolutionReason,
          note: resolutionNote,
        });

    if (result.ok) {
      const label = type === 'return' ? 'Return' : 'Replacement';
      setFeedback({
        variant: 'info',
        text: productName
          ? `${label} requested for ${productName} (${resolutionReason}).`
          : `${label} requested (${resolutionReason}).`,
      });
      setResolutionTarget(null);
      setResolutionNote('');
    } else {
      setFeedback({ variant: 'warning', text: result.error });
    }
  };

  return (
    <div className="stack-lg">
      <PageHeader
        title={`Order ${order.id}`}
        subtitle={`Placed on ${order.date} • ${order.shopName}`}
        actions={
          <div className="row-wrap">
            <StatusBadge status={order.status} />
            {canAdvance && (
              <Button
                variant="outline"
                size="sm"
                onClick={() => advanceOrderStatus(order.id)}
              >
                Simulate Next Status
              </Button>
            )}
            {isDelivered && (
              <>
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => setResolutionTarget({ type: 'return' })}
                >
                  Request Return
                </Button>
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => setResolutionTarget({ type: 'replace' })}
                >
                  Request Replace
                </Button>
              </>
            )}
            <Link href="/orders">
              <Button variant="secondary" size="sm">
                Back to Orders
              </Button>
            </Link>
          </div>
        }
      />

      {feedback && (
        <Notification
          variant={feedback.variant}
          message={feedback.text}
          onDismiss={() => setFeedback(null)}
        />
      )}

      {order.resolution && (
        <Notification
          variant={order.status === 'replaced' ? 'success' : 'warning'}
          title={
            order.resolution.type === 'return'
              ? 'Return Request Active'
              : 'Replacement Request Active'
          }
          message={`Reason: ${order.resolution.reason}${order.resolution.note ? ` — ${order.resolution.note}` : ''}`}
        />
      )}

      <Card title="Order Status Timeline">
        <OrderStatusStepper currentStatus={order.status} />
      </Card>

      <div className="grid grid-2">
        <Card title="Purchased Items">
          <div className="stack-md">
            {order.items.map((item) => {
              const itemRes = item.resolution;
              const itemCanAdvance =
                itemRes && !TERMINAL_STATUSES.has(itemRes.status);

              return (
                <div
                  key={item.productId}
                  className="stack-sm"
                  style={{
                    paddingBottom: '0.75rem',
                    borderBottom: '1px solid var(--color-border)',
                  }}
                >
                  <div className="row-between">
                    <div>
                      <Link href={`/products/${item.productId}`}>
                        <strong>
                          {item.emoji} {item.name}
                        </strong>
                      </Link>
                      <p className="text-muted">
                        {item.unit} • Qty {item.quantity} × ₹{item.price}
                      </p>
                    </div>
                    <strong>₹{item.price * item.quantity}</strong>
                  </div>

                  {itemRes && (
                    <div className="row-between">
                      <div className="row-wrap">
                        <StatusBadge status={itemRes.status} />
                        <span className="text-muted">{itemRes.reason}</span>
                      </div>
                      {itemCanAdvance && (
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() =>
                            advanceProductResolution({
                              orderId: order.id,
                              productId: item.productId,
                            })
                          }
                        >
                          Next Item Status
                        </Button>
                      )}
                    </div>
                  )}

                  {canRateOrder && (
                    <div className="row-wrap">
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => {
                          setRatingItem(item);
                          setStars(5);
                        }}
                      >
                        Rate Product
                      </Button>
                      {!itemRes && (
                        <>
                          <Button
                            size="sm"
                            variant="secondary"
                            onClick={() =>
                              setResolutionTarget({
                                type: 'return',
                                productId: item.productId,
                                productName: item.name,
                              })
                            }
                          >
                            Return {item.name}
                          </Button>
                          <Button
                            size="sm"
                            variant="secondary"
                            onClick={() =>
                              setResolutionTarget({
                                type: 'replace',
                                productId: item.productId,
                                productName: item.name,
                              })
                            }
                          >
                            Replace {item.name}
                          </Button>
                        </>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
            {!canRateOrder && (
              <p className="text-muted">
                Product ratings, returns, and replacements unlock once this order reaches Delivered status.
              </p>
            )}
          </div>
        </Card>

        <Card title="Delivery & Bill Breakdown">
          <div className="stack-sm">
            <p>
              <strong>Recipient:</strong> {order.address.fullName} ({order.address.phone})
            </p>
            <p className="text-muted">
              {order.address.street}, {order.address.city} - {order.address.pincode}
            </p>
            <p>
              <strong>Delivery Partner:</strong> {order.deliveryPartner}
            </p>
            <p>
              <strong>Payment:</strong> {order.paymentSummary || order.paymentMethod}
            </p>
            <div
              className="stack-sm"
              style={{
                marginTop: '0.5rem',
                paddingTop: '0.75rem',
                borderTop: '1px solid var(--color-border)',
              }}
            >
              <div className="row-between">
                <span className="text-muted">Subtotal</span>
                <span>₹{order.subtotal.toFixed(2)}</span>
              </div>
              <div className="row-between">
                <span className="text-muted">Discount</span>
                <span>−₹{order.discount.toFixed(2)}</span>
              </div>
              <div className="row-between">
                <span className="text-muted">Delivery Fee</span>
                <span>
                  {order.deliveryFee === 0 ? 'Free' : `₹${order.deliveryFee.toFixed(2)}`}
                </span>
              </div>
              <div className="row-between">
                <strong>Total</strong>
                <strong>₹{order.total.toFixed(2)}</strong>
              </div>
            </div>
          </div>
        </Card>
      </div>

      <Modal
        isOpen={Boolean(ratingItem)}
        onClose={() => setRatingItem(null)}
        title={ratingItem ? `Rate ${ratingItem.name}` : 'Rate Product'}
      >
        <form className="stack-md" onSubmit={handleSubmitRating}>
          <div className="field">
            <span className="field-label">Select Stars</span>
            <RatingStars value={stars} onChange={setStars} />
          </div>
          <Input
            label="Review Comment"
            placeholder="Freshness and delivery feedback..."
            value={comment}
            onChange={(e) => setComment(e.target.value)}
          />
          <div className="row-wrap" style={{ justifyContent: 'flex-end' }}>
            <Button variant="secondary" onClick={() => setRatingItem(null)}>
              Cancel
            </Button>
            <Button type="submit">Submit Rating</Button>
          </div>
        </form>
      </Modal>

      <Modal
        isOpen={Boolean(resolutionTarget)}
        onClose={() => setResolutionTarget(null)}
        title={
          resolutionTarget
            ? `${resolutionTarget.type === 'return' ? 'Return' : 'Replace'} ${resolutionTarget.productName || 'Order'}`
            : 'Request Resolution'
        }
      >
        <form className="stack-md" onSubmit={handleResolutionSubmit}>
          <Dropdown
            id="resolution-reason"
            label="Reason"
            options={RESOLUTION_REASONS}
            value={resolutionReason}
            onChange={(e) => setResolutionReason(e.target.value)}
          />
          <Input
            id="resolution-note"
            label="Additional Note (Optional)"
            placeholder="Describe the issue..."
            value={resolutionNote}
            onChange={(e) => setResolutionNote(e.target.value)}
          />
          <div className="row-wrap" style={{ justifyContent: 'flex-end' }}>
            <Button variant="secondary" onClick={() => setResolutionTarget(null)}>
              Cancel
            </Button>
            <Button type="submit">
              {resolutionTarget?.type === 'return'
                ? 'Submit Return Request'
                : 'Submit Replace Request'}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

export default OrderDetailsPage;
