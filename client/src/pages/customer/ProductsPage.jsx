import PageHeader from '../../components/common/PageHeader';
import Card from '../../components/common/Card';
import Input from '../../components/common/Input';
import Button from '../../components/common/Button';
import Badge from '../../components/common/Badge';

function ProductsPage() {
  return (
    <div className="stack-lg">
      <PageHeader
        title="Grocery Catalog"
        subtitle="Search and filter products across approved shopkeepers."
      />

      <Card>
        <div className="grid grid-3">
          <Input id="product-search" label="Search Products" placeholder="Milk, Apples, Rice..." />
          <div className="field">
            <label className="field-label" htmlFor="category-filter">
              Category
            </label>
            <select id="category-filter" className="field-input">
              <option value="">All Categories</option>
              <option value="fruits-veg">Fruits & Vegetables</option>
              <option value="dairy">Dairy & Bakery</option>
              <option value="staples">Staples & Grains</option>
            </select>
          </div>
          <div className="field">
            <label className="field-label" htmlFor="sort-filter">
              Sort By
            </label>
            <select id="sort-filter" className="field-input">
              <option value="relevance">Relevance</option>
              <option value="price-asc">Price: Low to High</option>
              <option value="rating">Customer Rating</option>
            </select>
          </div>
        </div>
      </Card>

      <div className="grid grid-4">
        <Card title="Sample Product Slot" subtitle="500 g • Category placeholder">
          <div className="stack-sm">
            <Badge variant="success">In Stock</Badge>
            <p className="text-muted">Shopkeeper price, discount & rating will appear here.</p>
            <Button size="sm" fullWidth>
              Add to Cart
            </Button>
          </div>
        </Card>
      </div>
    </div>
  );
}

export default ProductsPage;
