'use client';

import Button from './Button';
import './SearchBar.css';

function SearchBar({
  value = '',
  onChange,
  onSearch,
  placeholder = 'Search groceries, categories, or shops...',
  ariaLabel = 'Search',
  showSubmitButton = false,
  className = '',
}) {
  const handleSubmit = (event) => {
    event.preventDefault();
    if (onSearch) {
      onSearch(value);
    }
  };

  const handleClear = () => {
    if (onChange) {
      onChange('');
    }
    if (onSearch) {
      onSearch('');
    }
  };

  return (
    <form
      role="search"
      className={`searchbar ${className}`.trim()}
      onSubmit={handleSubmit}
    >
      <span className="searchbar-icon" aria-hidden="true">
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <circle cx="11" cy="11" r="8" />
          <path d="m21 21-4.35-4.35" />
        </svg>
      </span>
      <input
        type="text"
        role="searchbox"
        className="searchbar-input"
        value={value}
        onChange={(e) => onChange && onChange(e.target.value)}
        placeholder={placeholder}
        aria-label={ariaLabel}
      />
      {value && (
        <button
          type="button"
          className="searchbar-clear"
          onClick={handleClear}
          aria-label="Clear search"
        >
          ×
        </button>
      )}
      {showSubmitButton && (
        <Button type="submit" size="sm">
          Search
        </Button>
      )}
    </form>
  );
}

export default SearchBar;
