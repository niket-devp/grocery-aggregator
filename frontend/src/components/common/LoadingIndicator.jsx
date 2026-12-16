'use client';

import './LoadingIndicator.css';

function LoadingIndicator({
  label = 'Loading...',
  size = 'md',
  fullWidth = false,
  className = '',
}) {
  return (
    <div
      role="status"
      aria-live="polite"
      className={`loading-indicator ${fullWidth ? 'loading-indicator-full' : ''} ${className}`.trim()}
    >
      <span className={`loading-spinner loading-spinner-${size}`} aria-hidden="true" />
      {label && <span>{label}</span>}
    </div>
  );
}

export default LoadingIndicator;
