import './CategoryCard.css';

function CategoryCard({ category, active = false, onSelect }) {
  const { name, icon = '🥦', itemCount } = category;

  return (
    <button
      type="button"
      className={`category-card ${active ? 'is-active' : ''}`.trim()}
      aria-pressed={active}
      onClick={() => onSelect && onSelect(category)}
    >
      <span className="category-card-icon" aria-hidden="true">
        {icon}
      </span>
      <span className="category-card-name">{name}</span>
      {typeof itemCount === 'number' && (
        <span className="category-card-count">{itemCount} items</span>
      )}
    </button>
  );
}

export default CategoryCard;
