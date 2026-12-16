'use client';

import { CategoryArtwork } from './ProductArtwork';
import './CategoryCard.css';

const KNOWN_ARTWORK_IDS = new Set(['fruits', 'dairy', 'staples', 'beverages']);

function CategoryCard({ category, active = false, onSelect }) {
  const { id, name, icon = '🥦', itemCount } = category;
  const hasVectorArt = KNOWN_ARTWORK_IDS.has(id);

  return (
    <button
      type="button"
      className={`category-card ${active ? 'is-active' : ''}`.trim()}
      aria-pressed={active}
      onClick={() => onSelect && onSelect(category)}
    >
      <span className="category-card-icon" aria-hidden="true">
        {hasVectorArt ? <CategoryArtwork categoryId={id} size={28} /> : icon}
      </span>
      <span className="category-card-name">{name}</span>
      {typeof itemCount === 'number' && (
        <span className="category-card-count">{itemCount} items</span>
      )}
    </button>
  );
}

export default CategoryCard;
