'use client';

import './Pagination.css';

function Pagination({
  currentPage = 1,
  totalPages = 1,
  onPageChange,
  totalItems,
  className = '',
}) {
  if (totalPages <= 1) {
    return null;
  }

  const pages = Array.from({ length: totalPages }, (_, index) => index + 1);

  return (
    <nav className={`pagination ${className}`.trim()} aria-label="Pagination">
      <span className="pagination-info">
        Page {currentPage} of {totalPages}
        {typeof totalItems === 'number' ? ` (${totalItems} items)` : ''}
      </span>

      <div className="pagination-controls">
        <button
          type="button"
          className="pagination-btn"
          disabled={currentPage <= 1}
          onClick={() => onPageChange(currentPage - 1)}
        >
          Prev
        </button>

        {pages.map((page) => (
          <button
            key={page}
            type="button"
            className={`pagination-btn ${page === currentPage ? 'is-active' : ''}`.trim()}
            aria-current={page === currentPage ? 'page' : undefined}
            onClick={() => onPageChange(page)}
          >
            {page}
          </button>
        ))}

        <button
          type="button"
          className="pagination-btn"
          disabled={currentPage >= totalPages}
          onClick={() => onPageChange(currentPage + 1)}
        >
          Next
        </button>
      </div>
    </nav>
  );
}

export default Pagination;
