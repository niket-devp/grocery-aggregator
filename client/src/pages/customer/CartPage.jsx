import { Link, useNavigate } from 'react-router-dom';
import PageHeader from '../../components/common/PageHeader';
import Card from '../../components/common/Card';
import Button from '../../components/common/Button';
import EmptyState from '../../components/common/EmptyState';
import StatusBadge from '../../components/common/StatusBadge';
import Notification from '../../components/common/Notification';
import { useCustomer } from '../../context/CustomerContext';

function CartPage() {
  const navigate = useNavigate();
  const {
    cartItems,
    shopGroups,
    cartTotals,
    incrementQuantity,
    decrementQuantity,
    removeFromCart,
    clearCart,
  } = useCustomer();

  const isEmpty = cartItems.length === 0;

  return (
    <div className="stack-lg">
      <PageHeader
        title="Your Cart"
        subtitle="Adjust quantities, remove items, and review per-shop shipments before checkout."
        actions={
          !isEmpty && (
            <Button variant="ghost" size="sm" onClick={clearCart}>
              Clear Cart
            </Button>
          )
        }
      />

      {shopGroups.length > 1 && (
        <Notification
          variant="info"
          title={`Items from ${shopGroups.length} Different Shops`}
          message="Orders and delivery partners are divided per shop automatically at checkout."
        />
      )}

      <div className="grid grid-2">
        {isEmpty ? (
          <EmptyState
            icon="🛒"
            title="Your cart is currently empty"
            description="Items added from the catalog will be listed here."
            action={
              <Link to="/products">
                <Button variant="outline">Browse Groceries</Button>
              </Link>
            }
          />
        ) : (
          <div className="stack-md">
            {shopGroups.map((group) => (
              <Card
                key={group.shopName}
                title={group.shopName}
                subtitle={`Delivery Partner: ${group.deliveryPartner}`}
              >
                <div className="stack-md">
                  <div className="row-between">
                    <StatusBadge variant="info">
                      {group.totals.itemCount} items • Subtotal ₹{group.totals.subtotal}
                    </StatusBadge>
                    <span className="text-muted">
                      Delivery: {group.totals.deliveryFee === 0 ? 'Free' : `₹${group.totals.deliveryFee}`}
                    </span>
                  </div>

                  {group.items.map((item) => (
                    <div
                      key={item.id}
                      className="row-between"
                      style={{
                        paddingBottom: '0.75rem',
                        borderBottom: '1px solid var(--color-border)',
                      }}
                    >
                      <div className="row-wrap">
                        <span aria-hidden="true" style={{ fontSize: '1.75rem' }}>
                          {item.emoji || '🛒'}
                        </span>
                        <div>
                          <Link to={`/products/${item.id}`}>
                            <strong>{item.name}</strong>
                          </Link>
                          <p className="text-muted">
                            {item.unit} • ₹{item.price} each
                          </p>
                        </div>
                      </div>

                      <div className="row-wrap">
                        <div className="product-card-stepper" aria-label={`Quantity for ${item.name}`}>
                          <button
                            type="button"
                            onClick={() => decrementQuantity(item.id)}
                            aria-label={`Decrease ${item.name}`}
                          >
                            −
                          </button>
                          <span>{item.quantity}</span>
                          <button
                            type="button"
                            onClick={() => incrementQuantity(item.id)}
                            aria-label={`Increase ${item.name}`}
                          >
                            +
                          </button>
                        </div>
                        <strong>₹{item.price * item.quantity}</strong>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => removeFromCart(item.id)}
                          aria-label={`Remove ${item.name}`}
                        >
                          Remove
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              </Card>
            ))}
          </div>
        )}

        <Card title="Order Summary" subtitle="Item total, MRP discount, and delivery calculation.">
          <div className="stack-sm">
            <div className="row-between">
              <span className="text-muted">MRP Total</span>
              <span>₹{cartTotals.mrpTotal.toFixed(2)}</span>
            </div>
            <div className="row-between">
              <span className="text-muted">Discount Savings</span>
              <span style={{ color: 'var(--color-success)' }}>
                −₹{cartTotals.discount.toFixed(2)}
              </span>
            </div>
            <div className="row-between">
              <span className="text-muted">Subtotal</span>
              <span>₹{cartTotals.subtotal.toFixed(2)}</span>
            </div>
            <div className="row-between">
              <span className="text-muted">Delivery Fee</span>
              <span>
                {cartTotals.deliveryFee === 0 ? 'Free' : `₹${cartTotals.deliveryFee.toFixed(2)}`}
              </span>
            </div>
            <div
              className="row-between"
              style={{
                paddingTop: '0.5rem',
                borderTop: '1px solid var(--color-border)',
              }}
            >
              <strong>Total</strong>
              <strong>₹{cartTotals.total.toFixed(2)}</strong>
            </div>

            <Button
              fullWidth
              disabled={isEmpty}
              onClick={() => navigate('/checkout')}
            >
              Proceed to Checkout
            </Button>
          </div>
        </Card>
      </div>
    </div>
  );
}

export default CartPage;
