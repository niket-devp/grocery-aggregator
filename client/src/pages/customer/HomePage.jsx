import { Link } from 'react-router-dom';
import PageHeader from '../../components/common/PageHeader';
import Card from '../../components/common/Card';
import Button from '../../components/common/Button';
import StatCard from '../../components/common/StatCard';

function HomePage() {
  return (
    <div className="stack-lg">
      <PageHeader
        title="Fresh Groceries Delivered Fast"
        subtitle="Browse local partner shops, add daily essentials to your cart, and track delivery in real time."
        actions={
          <Link to="/products">
            <Button>Browse Products</Button>
          </Link>
        }
      />

      <div className="grid grid-3">
        <StatCard label="Categories" value="Fruits, Dairy, Pantry" hint="Ready for catalog API" />
        <StatCard label="Nearby Partner Shops" value="Connected Soon" hint="Shopkeeper inventory sync" />
        <StatCard label="Order Tracking" value="Live Status" hint="Placed to Delivered" />
      </div>

      <Card
        title="Storefront Ready"
        subtitle="Featured categories and local shop products will render here once connected to the backend."
      >
        <div className="row-wrap">
          <Link to="/products">
            <Button variant="outline">Explore Catalog</Button>
          </Link>
          <Link to="/orders">
            <Button variant="secondary">View My Orders</Button>
          </Link>
        </div>
      </Card>
    </div>
  );
}

export default HomePage;
