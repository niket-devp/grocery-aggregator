import { useNavigate } from 'react-router-dom';
import PageHeader from '../../components/common/PageHeader';
import Card from '../../components/common/Card';
import CategoryCard from '../../components/domain/CategoryCard';
import Button from '../../components/common/Button';
import { MOCK_CATEGORIES } from '../../data/mockData';

function CategoriesPage() {
  const navigate = useNavigate();

  const openCategory = (categoryId) => {
    navigate(`/products?category=${encodeURIComponent(categoryId)}`);
  };

  return (
    <div className="stack-lg">
      <PageHeader
        title="Product Categories"
        subtitle="Explore grocery aisles and jump straight to filtered products."
      />

      <div className="grid grid-4">
        {MOCK_CATEGORIES.map((category) => (
          <CategoryCard
            key={category.id}
            category={category}
            onSelect={(cat) => openCategory(cat.id)}
          />
        ))}
      </div>

      <div className="grid grid-2">
        {MOCK_CATEGORIES.map((category) => (
          <Card
            key={category.id}
            title={`${category.icon} ${category.name}`}
            subtitle={`${category.itemCount} items available`}
          >
            <div className="row-between">
              <p className="text-muted">{category.description}</p>
              <Button size="sm" variant="outline" onClick={() => openCategory(category.id)}>
                Explore
              </Button>
            </div>
          </Card>
        ))}
      </div>
    </div>
  );
}

export default CategoriesPage;
