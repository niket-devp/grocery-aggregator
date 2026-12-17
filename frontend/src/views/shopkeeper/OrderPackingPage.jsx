'use client';

import { useState } from 'react';
import PageHeader from '../../components/common/PageHeader';
import Card from '../../components/common/Card';
import Button from '../../components/common/Button';
import StatusBadge from '../../components/common/StatusBadge';
import Notification from '../../components/common/Notification';
import EmptyState from '../../components/common/EmptyState';
import { useShopkeeper } from '../../context/ShopkeeperContext';

function OrderPackingPage() {
  const { orders, packOrder, markOrderPickedUp } = useShopkeeper();
  const [feedback, setFeedback] = useState(null);

  const packingQueue = orders.filter(
    (order) => order.status === 'accepted' || order.status === 'packed'
  );

  return (
    <div className="stack-lg">
      <PageHeader
        title="Order Packing"
        subtitle="Pack accepted orders item-by-item and hand them over to the delivery partner."
      />

      {feedback && (
        <Notification
          variant={feedback.variant}
          message={feedback.text}
          onDismiss={() => setFeedback(null)}
        />
      )}

      {packingQueue.length > 0 ? (
        <div className="grid grid-2">
          {packingQueue.map((order) => (
            <Card
              key={order.id}
              title={`${order.id} — ${order.customer}`}
              subtitle={order.address}
            >
              <div className="stack-md">
                <div className="row-between">
                  <StatusBadge status={order.status} />
                  <strong>Total: ₹{order.total}</strong>
                </div>

                <div className="stack-sm">
                  {order.items.map((item) => (
                    <div
                      key={item.productId}
                      className="row-between"
                      style={{
                        paddingBottom: '0.4rem',
                        borderBottom: '1px solid var(--color-border)',
                      }}
                    >
                      <span>{item.name}</span>
                      <strong>Qty: {item.quantity}</strong>
                    </div>
                  ))}
                </div>

                {order.status === 'accepted' ? (
                  <Button
                    fullWidth
                    onClick={async () => {
                      const res = await packOrder(order.id);
                      setFeedback(
                        res.ok
                          ? {
                              variant: 'success',
                              text: `Order ${order.id} packed and ready for delivery pickup.`,
                            }
                          : { variant: 'danger', text: res.error }
                      );
                    }}
                  >
                    Mark as Packed
                  </Button>
                ) : (
                  <Button
                    fullWidth
                    variant="outline"
                    onClick={async () => {
                      const res = await markOrderPickedUp(order.id);
                      setFeedback(
                        res.ok
                          ? {
                              variant: 'info',
                              text: `Order ${order.id} handed over to rider (Picked Up).`,
                            }
                          : { variant: 'danger', text: res.error }
                      );
                    }}
                  >
                    Mark Picked Up
                  </Button>
                )}
              </div>
            </Card>
          ))}
        </div>
      ) : (
        <EmptyState
          icon="📦"
          title="No orders to pack right now"
          description="Accepted orders from Order Management will appear here for packing."
        />
      )}
    </div>
  );
}

export default OrderPackingPage;
