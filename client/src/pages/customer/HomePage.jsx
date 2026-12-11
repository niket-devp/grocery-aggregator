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
import { usePincodeProducts } from '../../hooks/usePincodeProducts';

function HomePage() {
  const navigate = useNavigate();
  const { pincode } = usePincode();
  const [search, setSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('');
  const [cartQty, setCartQty] = useState({});

  const { products, loading, isPreviewFallback, queryUrl } = usePincodeProducts({
    pincode,
    category: selectedCategory,
    sort: 'lowest_price',
  });

  const handleSearchSubmit = (query) => {
    const trimmed = query.trim();
    navigate(trimmed ? `/products?q=${encodeURIComponent(trimmed)}` : '/products');
  };

  const updateQty = (product, delta) => {
    setCartQty((prev) => ({
      ...prev,
      [product.id]: Math.max(0, (prev[product.id] || 0) + delta),
    }));
  };

  return (
    <div className="stack-lg">
      <PageHeader
        title="Fresh Groceries Delivered Fast"
        subtitle="Enter your pincode to discover products from nearby shops at the lowest available price."
        actions={
          <Link to="/products">
            <Button>Browse Products</Button>
          </Link>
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
        <StatCard label="Order Tracking" value="Live Status" hint="Placed to Delivered" />
      </div>

      <section className="stack-md">
        <div className="row-between">
          <h2>Shop by Category</h2>
          {selectedCategory && (
            <Button variant="ghost" size="sm" onClick={() => setSelectedCategory('')}>
              Show All
            </Button>
          )}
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
                    quantity={cartQty[product.id] || 0}
                    onAdd={(item) => updateQty(item, 1)}
                    onIncrement={(item) => updateQty(item, 1)}
                    onDecrement={(item) => updateQty(item, -1)}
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
