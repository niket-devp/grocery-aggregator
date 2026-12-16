'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import Card from '../../components/common/Card';
import StatCard from '../../components/common/StatCard';
import SearchBar from '../../components/common/SearchBar';
import Dropdown from '../../components/common/Dropdown';
import CategoryCard from '../../components/domain/CategoryCard';
import ProductCard from '../../components/domain/ProductCard';
import Pagination from '../../components/common/Pagination';
import LoadingIndicator from '../../components/common/LoadingIndicator';
import EmptyState from '../../components/common/EmptyState';
import Notification from '../../components/common/Notification';
import Button from '../../components/common/Button';
import {
  ClockIcon,
  LayersIcon,
  MapPinIcon,
  ShoppingBagIcon,
  TagIcon,
  TruckIcon,
} from '../../components/common/Icons';
import { MOCK_CATEGORIES } from '../../data/mockData';
import { MEASUREMENT_UNIT_OPTIONS } from '../../constants/units';
import { usePincode } from '../../context/PincodeContext';
import { useCustomer } from '../../context/CustomerContext';
import { usePincodeProducts } from '../../hooks/usePincodeProducts';

const CATEGORY_OPTIONS = MOCK_CATEGORIES.map((c) => ({ label: c.name, value: c.id }));
const SORT_OPTIONS = [
  { label: 'Lowest Price (Nearby)', value: 'lowest_price' },
  { label: 'Relevance', value: 'relevance' },
  { label: 'Customer Rating', value: 'rating' },
];

function ProductsPage() {
  const searchParams = useSearchParams();
  const { pincode } = usePincode();
  const {
    addToCart,
    incrementQuantity,
    decrementQuantity,
    getCartQuantity,
    cartTotals,
    requestOutOfStockNotify,
    hasRequestedStockNotify,
  } = useCustomer();

  const [searchInput, setSearchInput] = useState(searchParams.get('q') || '');
  const [appliedSearch, setAppliedSearch] = useState(searchParams.get('q') || '');
  const [category, setCategory] = useState(searchParams.get('category') || '');
  const [unit, setUnit] = useState(searchParams.get('unit') || '');
  const [sortBy, setSortBy] = useState('lowest_price');
  const [page, setPage] = useState(1);
  const [notifyFeedback, setNotifyFeedback] = useState('');

  const { products, totalPages, totalItems, loading, isPreviewFallback, queryUrl } =
    usePincodeProducts({
      pincode,
      q: appliedSearch,
      category,
      unit,
      sort: sortBy,
      page,
    });

  const handleCategoryChange = (nextCategory) => {
    setCategory(nextCategory);
    setPage(1);
  };

  return (
    <div className="stack-lg">
      <section className="storefront-banner" aria-label="FreshCart Storefront Overview">
        <div className="storefront-banner-copy">
          <span className="storefront-banner-eyebrow">
            <ClockIcon size={13} />
            <span>10-Minute Hyperlocal Delivery</span>
          </span>
          <h1 className="storefront-banner-title">Fresh Groceries Delivered Fast</h1>
          <p className="text-muted">
            Browse curated aisles, search essentials, and shop verified lowest prices across local neighborhood stores.
          </p>
        </div>
        <div className="storefront-banner-meta">
          <span className="storefront-meta-item">
            <TagIcon size={14} />
            <span>Lowest Nearby Price</span>
          </span>
          <span className="storefront-meta-item">
            <TruckIcon size={14} />
            <span>Per-Shop Fast Dispatch</span>
          </span>
        </div>
      </section>

      <div className="grid grid-3">
        <StatCard
          label="Categories"
          value={`${MOCK_CATEGORIES.length}`}
          hint="Curated grocery aisles"
          icon={<LayersIcon size={16} />}
        />
        <StatCard
          label="Delivery Area"
          value={pincode || 'Not Set'}
          hint={pincode ? 'Querying nearby lowest prices' : 'Enter pincode above'}
          icon={<MapPinIcon size={16} />}
        />
        <StatCard
          label="Your Cart"
          value={`${cartTotals.itemCount} items`}
          hint={
            cartTotals.subtotal > 0
              ? `Subtotal ₹${cartTotals.subtotal}`
              : 'Add items to checkout'
          }
          icon={<ShoppingBagIcon size={16} />}
        />
      </div>

      <section className="stack-md">
        <div className="row-between">
          <h2>Shop by Category</h2>
          {category && (
            <Button variant="ghost" size="sm" onClick={() => handleCategoryChange('')}>
              Show All
            </Button>
          )}
        </div>
        <div className="grid grid-4">
          {MOCK_CATEGORIES.map((item) => (
            <CategoryCard
              key={item.id}
              category={item}
              active={category === item.id}
              onSelect={(selected) =>
                handleCategoryChange(category === selected.id ? '' : selected.id)
              }
            />
          ))}
        </div>
      </section>

      <Card>
        <div className="grid grid-4">
          <div className="field">
            <span className="field-label">Search Products</span>
            <SearchBar
              value={searchInput}
              onChange={(val) => {
                setSearchInput(val);
                if (!val) {
                  setAppliedSearch('');
                  setPage(1);
                }
              }}
              onSearch={(query) => {
                setAppliedSearch(query);
                setPage(1);
              }}
              ariaLabel="Search Products"
              placeholder="Milk, Apples, Rice..."
              showSubmitButton
            />
          </div>

          <Dropdown
            id="category-filter"
            label="Category"
            placeholder="All Categories"
            options={CATEGORY_OPTIONS}
            value={category}
            onChange={(e) => handleCategoryChange(e.target.value)}
          />

          <Dropdown
            id="unit-filter"
            label="Unit"
            placeholder="All Units"
            options={MEASUREMENT_UNIT_OPTIONS}
            value={unit}
            onChange={(e) => {
              setUnit(e.target.value);
              setPage(1);
            }}
          />

          <Dropdown
            id="sort-filter"
            label="Sort By"
            options={SORT_OPTIONS}
            value={sortBy}
            onChange={(e) => {
              setSortBy(e.target.value);
              setPage(1);
            }}
          />
        </div>
      </Card>

      <section className="stack-md">
        <h2>Nearby Products (Lowest Price)</h2>

        {notifyFeedback && (
          <Notification
            variant="info"
            title="Out-of-Stock Notification Saved"
            message={notifyFeedback}
            onDismiss={() => setNotifyFeedback('')}
            action={
              <Link href="/notifications">
                <Button size="sm" variant="secondary">
                  Notification Center
                </Button>
              </Link>
            }
          />
        )}

        {!pincode ? (
          <EmptyState
            icon="📍"
            title="Enter your pincode to view products"
            description="Products are loaded only for your delivery pincode from the backend. For UI preview, try pincode 411001 or 400001."
          />
        ) : loading ? (
          <LoadingIndicator fullWidth label={`Searching products in ${pincode}...`} />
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
              <>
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
                      isNotified={hasRequestedStockNotify(product.id)}
                      onNotify={(item) => {
                        requestOutOfStockNotify(item);
                        setNotifyFeedback(
                          `${item.name} is out of stock. An out-of-stock alert has been added to your Notification Center.`
                        );
                      }}
                    />
                  ))}
                </div>
                <Pagination
                  currentPage={page}
                  totalPages={totalPages}
                  totalItems={totalItems}
                  onPageChange={setPage}
                />
              </>
            ) : (
              <EmptyState
                title={`No products available in ${pincode}`}
                description="No preview or backend entries found for this pincode or filter. Try sample pincode 411001 or 400001, or reset filters."
                action={
                  (appliedSearch || category || unit) && (
                    <Button
                      variant="outline"
                      onClick={() => {
                        setSearchInput('');
                        setAppliedSearch('');
                        setCategory('');
                        setUnit('');
                        setPage(1);
                      }}
                    >
                      Reset Filters
                    </Button>
                  )
                }
              />
            )}
          </div>
        )}
      </section>
    </div>
  );
}

export default ProductsPage;
