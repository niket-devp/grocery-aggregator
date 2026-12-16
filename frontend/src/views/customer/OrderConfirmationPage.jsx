'use client';

import Link from 'next/link';
import { useParams } from 'next/navigation';
import PageHeader from '../../components/common/PageHeader';
import Card from '../../components/common/Card';
import Button from '../../components/common/Button';
import Notification from '../../components/common/Notification';
import EmptyState from '../../components/common/EmptyState';
import StatusBadge from '../../components/common/StatusBadge';
import OrderStatusStepper from '../../components/domain/OrderStatusStepper';
import { useCustomer } from '../../context/CustomerContext';

function OrderConfirmationPage() {
  const { orderId } = useParams() || {};
  const { getBatchOrdersForOrder } = useCustomer();
  const batchOrders = getBatchOrdersForOrder(orderId);

  if (batchOrders.length === 0) {
    return (
      <EmptyState
        title="Order not found"
        description="We could not locate this order confirmation."
        action={
          <Link href="/orders">
            <Button>Go to My Orders</Button>
          </Link>
        }
      />
    );
  }

  const primaryOrder = batchOrders[0];
  const combinedTotal = batchOrders.reduce((sum, o) => sum + o.total, 0);

  return (
    <div className="stack-lg">
      <PageHeader
        title="Order Confirmed!"
        subtitle={
          batchOrders.length > 1
            ? `Your cart was divided into ${batchOrders.length} shop orders, each with its own delivery partner.`
            : `Thank you! Your order ${primaryOrder.id} has been placed with ${primaryOrder.shopName}.`
        }
        actions={
          <div className="row-wrap">
            <Link href="/orders">
              <Button>View All Orders</Button>
            </Link>
            <Link href="/products">
              <Button variant="outline">Continue Shopping</Button>
            </Link>
          </div>
        }
      />

      <Notification
        variant="success"
        title={
          batchOrders.length > 1
            ? `${batchOrders.length} Shop Orders Placed Successfully (Total ₹${combinedTotal.toFixed(2)})`
            : `Order ${primaryOrder.id} Placed Successfully`
        }
        message={`Payment: ${primaryOrder.paymentSummary || primaryOrder.paymentMethod} • Delivering to ${primaryOrder.address.street}, ${primaryOrder.address.city} (${primaryOrder.address.pincode}).`}
      />

      {batchOrders.map((order) => (
        <Card
          key={order.id}
          title={`${order.id} — ${order.shopName}`}
          subtitle={`Assigned Delivery Partner: ${order.deliveryPartner}`}
        >
          <div className="stack-md">
            <div className="row-between">
              <StatusBadge status={order.status} />
              <Link href={`/orders/${order.id}`}>
                <Button size="sm" variant="outline">
                  Track Order
                </Button>
              </Link>
            </div>

            <OrderStatusStepper currentStatus={order.status} />

            <div className="stack-sm">
              {order.items.map((item) => (
                <div key={item.productId} className="row-between">
                  <span>
                    {item.emoji} {item.name} × {item.quantity}
                  </span>
                  <strong>₹{(item.price * item.quantity).toFixed(2)}</strong>
                </div>
              ))}
              <div
                className="row-between"
                style={{ paddingTop: '0.5rem', borderTop: '1px solid var(--color-border)' }}
              >
                <strong>Shop Order Total</strong>
                <strong>₹{order.total.toFixed(2)}</strong>
              </div>
            </div>
          </div>
        </Card>
      ))}
    </div>
  );
}

export default OrderConfirmationPage;
