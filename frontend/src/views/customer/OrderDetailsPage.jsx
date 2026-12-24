'use client';

import { useEffect, useState } from 'react';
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
import { getAccessToken } from '../../apiService/apiClient';
import { useCustomer } from '../../context/CustomerContext';

const RESOLUTION_REASONS = [
  { label: 'Damaged or broken packaging', value: 'Damaged or broken packaging' },
  { label: 'Expired or quality issue', value: 'Expired or quality issue' },
  { label: 'Wrong item delivered', value: 'Wrong item delivered' },
  { label: 'Missing item in parcel', value: 'Missing item in parcel' },
];

const TERMINAL_STATUSES = new Set(['returned', 'replaced', 'cancelled', 'rejected']);

function OrderDetailsPage() {
  const { orderId } = useParams() || {};
  const {
    getOrderById,
    fetchOrderDetail,
    cancelOrder,
    fetchOrderInvoice,
    advanceOrderStatus,
    requestOrderResolution,
    requestProductResolution,
    advanceProductResolution,
    submitProductRating,
  } = useCustomer();
  const order = getOrderById(orderId);
  const isBackendSession = Boolean(getAccessToken('customer'));

  const [ratingItem, setRatingItem] = useState(null);
  const [stars, setStars] = useState(5);
  const [comment, setComment] = useState('');
  const [submittingRating, setSubmittingRating] = useState(false);

  // { type: 'return' | 'replace', productId?: string, productName?: string }
  const [resolutionTarget, setResolutionTarget] = useState(null);
  const [resolutionReason, setResolutionReason] = useState(RESOLUTION_REASONS[0].value);
  const [resolutionNote, setResolutionNote] = useState('');
  const [submittingResolution, setSubmittingResolution] = useState(false);

  const [cancelModalOpen, setCancelModalOpen] = useState(false);
  const [cancelReason, setCancelReason] = useState('');
  const [cancellingOrder, setCancellingOrder] = useState(false);

  const [invoiceData, setInvoiceData] = useState(null);
  const [loadingInvoice, setLoadingInvoice] = useState(false);

  const [feedback, setFeedback] = useState(null);

  useEffect(() => {
    if (!orderId || !getAccessToken('customer')) return;
    fetchOrderDetail(orderId);
  }, [orderId, fetchOrderDetail]);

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
  const canCancel = ['placed', 'accepted', 'preparing', 'ready_for_pickup', 'packed'].includes(order.status);
  const canAdvance = !isBackendSession && !isDelivered && !TERMINAL_STATUSES.has(order.status);

  const handleSubmitRating = async (event) => {
    event.preventDefault();
    if (!ratingItem) return;

    setSubmittingRating(true);
    try {
      const result = await submitProductRating({
        productId: ratingItem.productId,
        masterProductId: ratingItem.masterProductId,
        orderId: order.rawId || order.id,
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
    } finally {
      setSubmittingRating(false);
    }
  };

  const handleResolutionSubmit = async (event) => {
    event.preventDefault();
    if (!resolutionTarget) return;

    setSubmittingResolution(true);
    try {
      const { type, productId, productName } = resolutionTarget;
      const result = productId
        ? await requestProductResolution({
            orderId: order.id,
            productId,
            type,
            reason: resolutionReason,
            note: resolutionNote,
          })
        : await requestOrderResolution({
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
    } finally {
      setSubmittingResolution(false);
    }
  };

  const handleCancelOrderSubmit = async (event) => {
    event.preventDefault();
    setCancellingOrder(true);
    try {
      const res = await cancelOrder(order.id, cancelReason.trim() || 'Cancelled by customer');
      if (res.ok) {
        setFeedback({ variant: 'info', text: `Order ${order.id} has been cancelled.` });
        setCancelModalOpen(false);
        setCancelReason('');
      } else {
        setFeedback({ variant: 'warning', text: res.error || 'Unable to cancel order.' });
      }
    } finally {
      setCancellingOrder(false);
    }
  };

  const handleOpenInvoice = async () => {
    setLoadingInvoice(true);
    try {
      const res = await fetchOrderInvoice(order.id);
      if (res.ok && res.invoice) {
        setInvoiceData(res.invoice);
      } else {
        setFeedback({ variant: 'warning', text: res.error || 'Unable to fetch invoice.' });
      }
    } finally {
      setLoadingInvoice(false);
    }
  };

  const handleDownloadInvoiceFile = () => {
    if (!invoiceData) return;
    const subtotal = Number(invoiceData.totals?.subtotal ?? invoiceData.subtotal ?? order.subtotal ?? 0);
    const discount = Number(
      invoiceData.totals?.discount ?? invoiceData.discountTotal ?? order.discount ?? 0
    );
    const taxRatePercent = Number(invoiceData.totals?.taxRatePercent ?? invoiceData.taxRatePercent ?? 5);
    const taxAmount = Number(invoiceData.totals?.taxAmount ?? invoiceData.taxAmount ?? order.taxAmount ?? 0);
    const deliveryFee = Number(
      invoiceData.totals?.deliveryFee ?? invoiceData.deliveryFee ?? order.deliveryFee ?? 0
    );
    const finalPayable = Number(
      invoiceData.totals?.finalPayable ?? invoiceData.totalAmount ?? order.total ?? 0
    );
    const lines = [
      `FRESHCART TAX INVOICE (${invoiceData.invoiceNumber})`,
      `Order ID: ${invoiceData.orderCode} | Date: ${String(invoiceData.orderDate).slice(0, 10)}`,
      `Shop: ${invoiceData.shop?.shop_name || invoiceData.shop?.name || order.shopName} (GST: ${invoiceData.shop?.gst_number || invoiceData.shop?.gstNumber || 'N/A'})`,
      `Customer: ${invoiceData.customer?.fullname || invoiceData.shippingAddress?.full_name || invoiceData.shippingAddress?.fullName || order.address.fullName}`,
      `Shipping Address: ${invoiceData.shippingAddress?.street || order.address.street}, ${invoiceData.shippingAddress?.city || order.address.city} - ${invoiceData.shippingAddress?.pincode || order.address.pincode}`,
      `--------------------------------------------------`,
      ...(invoiceData.items || []).map(
        (item) => {
          const unitPrice = Number(item.unit_price ?? item.price ?? 0);
          const qty = Number(item.quantity ?? 1);
          return `${item.product_name_snapshot || item.name} (${item.unit_snapshot || item.unit}) x ${qty} = Rs.${(unitPrice * qty).toFixed(2)}`;
        }
      ),
      `--------------------------------------------------`,
      `Subtotal: Rs.${subtotal.toFixed(2)}`,
      `Discount: -Rs.${discount.toFixed(2)}`,
      `Tax (${taxRatePercent}% GST incl.): Rs.${taxAmount.toFixed(2)}`,
      `Delivery Fee: Rs.${deliveryFee.toFixed(2)}`,
      `Final Payable: Rs.${finalPayable.toFixed(2)}`,
    ];
    const blob = new Blob([lines.join('\n')], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${invoiceData.invoiceNumber || order.id}.txt`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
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
            <Button
              variant="outline"
              size="sm"
              disabled={loadingInvoice}
              onClick={handleOpenInvoice}
            >
              {loadingInvoice ? 'Loading Invoice...' : 'Download Invoice'}
            </Button>
            {canCancel && (
              <Button
                variant="secondary"
                size="sm"
                onClick={() => setCancelModalOpen(true)}
              >
                Cancel Order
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
                      {!isBackendSession && itemCanAdvance && (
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
            <Button type="submit" disabled={submittingRating}>
              {submittingRating ? 'Submitting...' : 'Submit Rating'}
            </Button>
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
            <Button type="submit" disabled={submittingResolution}>
              {submittingResolution
                ? 'Submitting...'
                : resolutionTarget?.type === 'return'
                  ? 'Submit Return Request'
                  : 'Submit Replace Request'}
            </Button>
          </div>
        </form>
      </Modal>

      <Modal
        isOpen={cancelModalOpen}
        onClose={() => setCancelModalOpen(false)}
        title={`Cancel Order ${order.id}`}
      >
        <form className="stack-md" onSubmit={handleCancelOrderSubmit}>
          <Input
            id="cancel-order-reason"
            label="Cancellation Reason (Optional)"
            placeholder="Ordered by mistake, changing address..."
            value={cancelReason}
            onChange={(e) => setCancelReason(e.target.value)}
          />
          <div className="row-wrap" style={{ justifyContent: 'flex-end' }}>
            <Button variant="secondary" onClick={() => setCancelModalOpen(false)}>
              Keep Order
            </Button>
            <Button type="submit" variant="danger" disabled={cancellingOrder}>
              {cancellingOrder ? 'Cancelling...' : 'Confirm Cancel'}
            </Button>
          </div>
        </form>
      </Modal>

      <Modal
        isOpen={Boolean(invoiceData)}
        onClose={() => setInvoiceData(null)}
        title={invoiceData ? `Tax Invoice ${invoiceData.invoiceNumber}` : 'Tax Invoice'}
      >
        {invoiceData && (
          <div className="stack-md">
            <div className="stack-sm section-subcard">
              <div className="row-between">
                <strong>{invoiceData.shop?.shop_name || order.shopName}</strong>
                <span className="text-muted">GST: {invoiceData.shop?.gst_number || 'N/A'}</span>
              </div>
              <p className="text-muted">
                Order: {invoiceData.orderCode} • Date: {String(invoiceData.orderDate).slice(0, 10)}
              </p>
              <p className="text-muted">
                Ship To: {invoiceData.shippingAddress?.street || order.address.street},{' '}
                {invoiceData.shippingAddress?.city || order.address.city} -{' '}
                {invoiceData.shippingAddress?.pincode || order.address.pincode}
              </p>
            </div>
            <div className="stack-sm">
              {(invoiceData.items || []).map((item, idx) => {
                const unitPrice = Number(item.unit_price ?? item.price ?? 0);
                const qty = Number(item.quantity ?? 1);
                return (
                  <div key={`${item.product_name_snapshot || item.name}-${idx}`} className="row-between">
                    <span>
                      {item.product_name_snapshot || item.name} × {qty}
                    </span>
                    <strong>₹{(unitPrice * qty).toFixed(2)}</strong>
                  </div>
                );
              })}
            </div>
            <div className="stack-sm summary-total-row">
              <div className="row-between">
                <span className="text-muted">Subtotal</span>
                <span>
                  ₹{Number(invoiceData.totals?.subtotal ?? invoiceData.subtotal ?? order.subtotal ?? 0).toFixed(2)}
                </span>
              </div>
              <div className="row-between">
                <span className="text-muted">Discount</span>
                <span>
                  −₹{Number(invoiceData.totals?.discount ?? invoiceData.discountTotal ?? order.discount ?? 0).toFixed(2)}
                </span>
              </div>
              <div className="row-between">
                <span className="text-muted">
                  GST ({invoiceData.totals?.taxRatePercent ?? invoiceData.taxRatePercent ?? 5}%)
                </span>
                <span>
                  ₹{Number(invoiceData.totals?.taxAmount ?? invoiceData.taxAmount ?? order.taxAmount ?? 0).toFixed(2)}
                </span>
              </div>
              <div className="row-between">
                <span className="text-muted">Delivery Fee</span>
                <span>
                  ₹{Number(invoiceData.totals?.deliveryFee ?? invoiceData.deliveryFee ?? order.deliveryFee ?? 0).toFixed(2)}
                </span>
              </div>
              <div className="row-between">
                <strong>Final Payable</strong>
                <strong>
                  ₹{Number(invoiceData.totals?.finalPayable ?? invoiceData.totalAmount ?? order.total ?? 0).toFixed(2)}
                </strong>
              </div>
            </div>
            <div className="row-wrap" style={{ justifyContent: 'flex-end' }}>
              <Button variant="secondary" onClick={() => setInvoiceData(null)}>
                Close
              </Button>
              <Button onClick={handleDownloadInvoiceFile}>Download (.txt)</Button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}

export default OrderDetailsPage;
