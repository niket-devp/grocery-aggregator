'use client';

import './RatingStars.css';

function RatingStars({ value = 0, onChange, readOnly = false, ariaLabel = 'Product rating' }) {
  if (readOnly) {
    return (
      <span className="rating-stars-display" aria-label={`${value} out of 5 stars`}>
        {'★'.repeat(Math.round(value))}
        {'☆'.repeat(Math.max(0, 5 - Math.round(value)))}
      </span>
    );
  }

  return (
    <div className="rating-stars" role="radiogroup" aria-label={ariaLabel}>
      {[1, 2, 3, 4, 5].map((star) => {
        const filled = star <= value;
        return (
          <button
            key={star}
            type="button"
            role="radio"
            aria-checked={value === star}
            aria-label={`${star} ${star === 1 ? 'star' : 'stars'}`}
            className={`rating-star-btn ${filled ? 'is-filled' : ''}`.trim()}
            onClick={() => onChange && onChange(star)}
          >
            {filled ? '★' : '☆'}
          </button>
        );
      })}
    </div>
  );
}

export default RatingStars;
