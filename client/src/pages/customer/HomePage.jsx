import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import PageHeader from '../../components/common/PageHeader';
import Button from '../../components/common/Button';
import StatCard from '../../components/common/StatCard';
import SearchBar from '../../components/common/SearchBar';
import CategoryCard from '../../components/domain/CategoryCard';
import ProductCard from '../../components/domain/ProductCard';
import LoadingIndicator from '../../components/common/LoadingIndicator';
import EmptyState from '../../components/common/EmptyState';
import Notification from '../../components/common/Notification';
import { MOCK_CATEGORIES } from '../../data/mockData';
import { usePincode } from '../../context/PincodeContext';
import { useCustomer } from '../../context/CustomerContext';
import { usePincodeProducts } from '../../hooks/usePincodeProducts';

function HomePage() {
  const navigate = useNavigate();
  const { pincode } = usePincode();
  const { addToCart, incrementQuantity, decrementQuantity, getCartQuantity, cartTotals } =
    useCustomer();
  const [search, setSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('');

  const { products, loading, isPreviewFallback, queryUrl } = usePincodeProducts({
    pincode,
    category: selectedCategory,
    sort: 'lowest_price',
  });

  const handleSearchSubmit = (query) => {
    const trimmed = query.trim();
    navigate(trimmed ? `/products?q=${encodeURIComponent(trimmed)}` : '/products');
  };

  return (
    <div className="stack-lg">
      <PageHeader
        title="Fresh Groceries Delivered Fast"
        subtitle="Enter your pincode to discover products from nearby shops at the lowest available price."
        actions={
          <div className="row-wrap">
            <Link to="/categories">
              <Button variant="outline">All Categories</Button>
            </Link>
            <Link to="/products">
              <Button>Browse Products</Button>
            </Link>
          </div>
        }
      />

      <SearchBar
        value={search}
        onChange={setSearch}
        onSearch={handleSearchSubmit}
        ariaLabel="Search groceries"
        placeholder="Search milk, apples, rice..."
        showSubmitButton
      />

      <div className="grid grid-3">
        <StatCard label="Categories" value={`${MOCK_CATEGORIES.length}`} hint="Curated grocery aisles" />
        <StatCard
          label="Delivery Area"
          value={pincode || 'Not Set'}
          hint={pincode ? 'Querying nearby lowest prices' : 'Enter pincode above'}
        />
        <StatCard
          label="Your Cart"
          value={`${cartTotals.itemCount} items`}
          hint={cartTotals.subtotal > 0 ? `Subtotal ₹${cartTotals.subtotal}` : 'Add items to checkout'}
        />
      </div>

      <section className="stack-md">
        <div className="row-between">
          <h2>Shop by Category</h2>
          <div className="row-wrap">
            {selectedCategory && (
              <Button variant="ghost" size="sm" onClick={() => setSelectedCategory('')}>
                Show All
              </Button>
            )}
            <Link to="/categories">
              <Button variant="secondary" size="sm">
                View All Categories
              </Button>
            </Link>
          </div>
        </div>
        <div className="grid grid-4">
          {MOCK_CATEGORIES.map((category) => (
            <CategoryCard
              key={category.id}
              category={category}
              active={selectedCategory === category.id}
              onSelect={(cat) =>
                setSelectedCategory((prev) => (prev === cat.id ? '' : cat.id))
              }
            />
          ))}
        </div>
      </section>

      <section className="stack-md">
        <h2>Nearby Products (Lowest Price)</h2>

        {!pincode ? (
          <EmptyState
            icon="📍"
            title="Enter your pincode to view products"
            description="Products are loaded only for your delivery pincode from the backend. For UI preview, try pincode 411001 or 400001."
          />
        ) : loading ? (
          <LoadingIndicator fullWidth label={`Fetching lowest-price products for ${pincode}...`} />
        ) : (
          <div className="stack-md">
            {isPreviewFallback && (
              <Notification
                variant="info"
                title={`UI Preview Entries for Pincode ${pincode}`}
                message={`Backend query fired: GET ${queryUrl}. Showing sample validation products for ${pincode} until Express API is connected.`}
              />
            )}

            {products.length > 0 ? (
              <div className="grid grid-4">
                {products.map((product) => (
                  <ProductCard
                    key={product.id}
                    product={product}
                    detailPath={`/products/${product.id}`}
                    quantity={getCartQuantity(product.id)}
                    onAdd={addToCart}
                    onIncrement={(item) => incrementQuantity(item.id)}
                    onDecrement={(item) => decrementQuantity(item.id)}
                  />
                ))}
              </div>
            ) : (
              <EmptyState
                icon="🛒"
                title={`No products available in ${pincode}`}
                description="No preview or backend entries found for this pincode. Try sample pincode 411001 or 400001."
              />
            )}
          </div>
        )}
      </section>
    </div>
  );
}

export default HomePage;
