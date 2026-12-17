'use client';

import { useMemo, useState } from 'react';
import PageHeader from '../../components/common/PageHeader';
import Card from '../../components/common/Card';
import DataTable from '../../components/common/DataTable';
import StatusBadge from '../../components/common/StatusBadge';
import Button from '../../components/common/Button';
import Dropdown from '../../components/common/Dropdown';
import Modal from '../../components/common/Modal';
import ConfirmDialog from '../../components/common/ConfirmDialog';
import Notification from '../../components/common/Notification';
import { useShopkeeper } from '../../context/ShopkeeperContext';

const STATUS_OPTIONS = [
  { label: 'Placed', value: 'placed' },
  { label: 'Accepted', value: 'accepted' },
  { label: 'Packed', value: 'packed' },
  { label: 'Picked Up', value: 'picked_up' },
  { label: 'Delivered', value: 'delivered' },
  { label: 'Rejected', value: 'rejected' },
];

function ShopOrdersPage() {
  const {
    orders,
    returnedOrders = [],
    acceptOrder,
    rejectOrder,
    packOrder,
    markOrderPickedUp,
    receiveReturnedOrder,
  } = useShopkeeper();

  const [statusFilter, setStatusFilter] = useState('');
  const [detailOrder, setDetailOrder] = useState(null);
  const [rejectTarget, setRejectTarget] = useState(null);
  const [feedback, setFeedback] = useState(null);

  const filteredOrders = useMemo(() => {
    return orders
      .filter((order) => !statusFilter || order.status === statusFilter)
      .map((order) => ({
        ...order,
        itemsSummary: order.items.map((i) => `${i.name} × ${i.quantity}`).join(', '),
      }));
  }, [orders, statusFilter]);

  const handleAccept = async (order) => {
    const result = await acceptOrder(order.id);
    if (result.ok) {
      setFeedback({
        variant: 'success',
        text: `Accepted ${order.id} and reserved stock for its items.`,
      });
    } else {
      setFeedback({ variant: 'danger', text: result.error });
    }
  };

  const handleRejectConfirm = async () => {
    if (!rejectTarget) return;
    const result = await rejectOrder(rejectTarget.id);
    if (result.ok) {
      setFeedback({
        variant: 'warning',
        text: `Order ${rejectTarget.id} has been rejected.`,
      });
    } else {
      setFeedback({ variant: 'danger', text: result.error });
    }
    setRejectTarget(null);
  };

  const columns = [
    { key: 'id', header: 'Order ID', sortable: true },
    { key: 'customer', header: 'Customer' },
    { key: 'itemsSummary', header: 'Items' },
    { key: 'total', header: 'Total (₹)', align: 'right' },
    {
      key: 'status',
      header: 'Status',
      render: (row) => <StatusBadge status={row.status} />,
    },
    {
      key: 'actions',
      header: 'Actions',
      align: 'right',
      render: (row) => (
        <div className="row-wrap" style={{ justifyContent: 'flex-end' }}>
          <Button size="sm" variant="secondary" onClick={() => setDetailOrder(row)}>
            View
          </Button>
          {row.status === 'placed' && (
            <>
              <Button size="sm" variant="outline" onClick={() => handleAccept(row)}>
                Accept
              </Button>
              <Button size="sm" variant="ghost" onClick={() => setRejectTarget(row)}>
                Reject
              </Button>
            </>
          )}
          {row.status === 'accepted' && (
            <Button
              size="sm"
              onClick={async () => {
                const res = await packOrder(row.id);
                setFeedback(
                  res.ok
                    ? { variant: 'info', text: `Marked ${row.id} as packed.` }
                    : { variant: 'danger', text: res.error }
                );
              }}
            >
              Mark Packed
            </Button>
          )}
          {row.status === 'packed' && (
            <Button
              size="sm"
              variant="outline"
              onClick={async () => {
                const res = await markOrderPickedUp(row.id);
                setFeedback(
                  res.ok
                    ? { variant: 'success', text: `${row.id} handed over for pickup.` }
                    : { variant: 'danger', text: res.error }
                );
              }}
            >
              Confirm Pickup
            </Button>
          )}
        </div>
      ),
    },
  ];

  return (
    <div className="stack-lg">
      <PageHeader
        title="Shop Orders"
        subtitle="Accept or reject incoming orders (with stock reservation), pack accepted orders, and update status."
      />

      {feedback && (
        <Notification
          variant={feedback.variant}
          message={feedback.text}
          onDismiss={() => setFeedback(null)}
        />
      )}

      <Card>
        <div className="grid grid-2">
          <Dropdown
            id="shop-order-status-filter"
            label="Filter by Status"
            placeholder="All Orders"
            options={STATUS_OPTIONS}
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
          />
        </div>
      </Card>

      <DataTable
        columns={columns}
        data={filteredOrders}
        ariaLabel="Shop order queue"
      />

      <Modal
        isOpen={Boolean(detailOrder)}
        onClose={() => setDetailOrder(null)}
        title={detailOrder ? `Order ${detailOrder.id}` : 'Order Details'}
      >
        {detailOrder && (
          <div className="stack-md">
            <div className="row-between">
              <strong>{detailOrder.customer}</strong>
              <StatusBadge status={detailOrder.status} />
            </div>
            <p className="text-muted">{detailOrder.address}</p>
            <div className="stack-sm">
              {detailOrder.items.map((item) => (
                <div key={item.productId} className="row-between">
                  <span>
                    {item.name} × {item.quantity}
                  </span>
                  <strong>₹{item.price * item.quantity}</strong>
                </div>
              ))}
            </div>
          </div>
        )}
      </Modal>

      <ConfirmDialog
        isOpen={Boolean(rejectTarget)}
        title="Reject Order"
        message={
          rejectTarget
            ? `Are you sure you want to reject ${rejectTarget.id} from ${rejectTarget.customer}?`
            : ''
        }
        confirmLabel="Reject Order"
        onCancel={() => setRejectTarget(null)}
        onConfirm={handleRejectConfirm}
      />

      {returnedOrders.length > 0 && (
        <Card
          title="Returned Orders"
          subtitle="Confirm receipt of returned items to automatically restore inventory."
        >
          <div className="stack-sm">
            {returnedOrders.map((ret) => (
              <div key={ret.id} className="row-between">
                <div>
                  <strong>
                    {ret.orderId} — {ret.productName} (×{ret.quantity})
                  </strong>
                  <p className="text-muted">
                    {ret.customer} • Reason: {ret.reason}
                  </p>
                </div>
                <div className="row-wrap">
                  <StatusBadge status={ret.status} />
                  {!ret.restocked && (
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={async () => {
                        const res = await receiveReturnedOrder(ret.id);
                        setFeedback(
                          res.ok
                            ? {
                                variant: 'success',
                                text: `Return ${ret.orderId} received and stock restored.`,
                              }
                            : { variant: 'danger', text: res.error }
                        );
                      }}
                    >
                      Receive Return
                    </Button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </Card>
      )}
    </div>
  );
}

export default ShopOrdersPage;
