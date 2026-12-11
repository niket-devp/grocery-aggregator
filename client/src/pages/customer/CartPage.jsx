import { Link } from 'react-router-dom';
import PageHeader from '../../components/common/PageHeader';
import Card from '../../components/common/Card';
import Button from '../../components/common/Button';
import EmptyState from '../../components/common/EmptyState';

function CartPage() {
  return (
    <div className="stack-lg">
      <PageHeader
        title="Your Cart"
        subtitle="Review selected grocery items, delivery address, and place your order."
      />

      <div className="grid grid-2">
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

        <Card title="Order Summary" subtitle="Item total, discounts, and checkout action.">
          <div className="stack-sm">
            <div className="row-between">
              <span className="text-muted">Subtotal</span>
              <span>₹0.00</span>
            </div>
            <div className="row-between">
              <span className="text-muted">Delivery Fee</span>
              <span>₹0.00</span>
            </div>
            <div className="row-between">
              <strong>Total</strong>
              <strong>₹0.00</strong>
            </div>
            <Button fullWidth disabled>
              Place Order
            </Button>
          </div>
        </Card>
      </div>
    </div>
  );
}

export default CartPage;
