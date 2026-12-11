import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import PageHeader from '../../components/common/PageHeader';
import Card from '../../components/common/Card';
import SearchBar from '../../components/common/SearchBar';
import Dropdown from '../../components/common/Dropdown';
import ProductCard from '../../components/domain/ProductCard';
import Pagination from '../../components/common/Pagination';
import LoadingIndicator from '../../components/common/LoadingIndicator';
import EmptyState from '../../components/common/EmptyState';
import Notification from '../../components/common/Notification';
import Button from '../../components/common/Button';
import { MOCK_CATEGORIES } from '../../data/mockData';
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
  const [searchParams] = useSearchParams();
  const { pincode } = usePincode();
  const { addToCart, incrementQuantity, decrementQuantity, getCartQuantity } =
    useCustomer();
  const [searchInput, setSearchInput] = useState(searchParams.get('q') || '');
  const [appliedSearch, setAppliedSearch] = useState(searchParams.get('q') || '');
  const [category, setCategory] = useState(searchParams.get('category') || '');
  const [sortBy, setSortBy] = useState('lowest_price');
  const [page, setPage] = useState(1);

  const { products, totalPages, totalItems, loading, isPreviewFallback, queryUrl } =
    usePincodeProducts({
      pincode,
      q: appliedSearch,
      category,
      sort: sortBy,
      page,
    });

  return (
    <div className="stack-lg">
      <PageHeader
        title="Grocery Catalog"
        subtitle="Search and filter nearby products returned by the backend for your pincode."
      />

      <Card>
        <div className="grid grid-3">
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
            onChange={(e) => {
              setCategory(e.target.value);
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

      {!pincode ? (
        <EmptyState
          icon="📍"
          title="Enter your pincode first"
          description="Products are only displayed for a given pincode and fetched with lowest-price sorting from the backend. For UI preview, try 411001 or 400001."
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
              title="No matching groceries"
              description={`No products returned for pincode ${pincode}. Try sample pincode 411001 or 400001, or reset filters.`}
              action={
                <Button
                  variant="outline"
                  onClick={() => {
                    setSearchInput('');
                    setAppliedSearch('');
                    setCategory('');
                  }}
                >
                  Reset Filters
                </Button>
              }
            />
          )}
        </div>
      )}
    </div>
  );
}

export default ProductsPage;
