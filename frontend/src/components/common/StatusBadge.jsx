'use client';

import './Badge.css';

const STATUS_VARIANT_MAP = {
  placed: 'info',
  pending: 'warning',
  accepted: 'info',
  packed: 'info',
  picked_up: 'info',
  out_for_delivery: 'warning',
  delivered: 'success',
  return_requested: 'warning',
  return_approved: 'info',
  returned: 'neutral',
  replace_requested: 'warning',
  replace_approved: 'info',
  replaced: 'success',
  completed: 'success',
  active: 'success',
  allowed: 'success',
  inactive: 'danger',
  restricted: 'danger',
  approved: 'success',
  available: 'success',
  in_stock: 'success',
  low_stock: 'warning',
  out_of_stock: 'danger',
  rejected: 'danger',
  cancelled: 'danger',
  offline: 'neutral',
};

function StatusBadge({ children, status, variant, className = '' }) {
  const normalizedKey = status ? String(status).toLowerCase().replace(/\s+/g, '_') : '';
  const resolvedVariant = variant || STATUS_VARIANT_MAP[normalizedKey] || 'neutral';
  const label = children ?? (status ? String(status).replace(/_/g, ' ') : '');

  return (
    <span className={`badge badge-${resolvedVariant} ${className}`.trim()}>
      {label}
    </span>
  );
}

export default StatusBadge;
