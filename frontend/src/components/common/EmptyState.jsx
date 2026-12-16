'use client';

import {
  BellIcon,
  CheckCircleIcon,
  MapPinIcon,
  PackageIcon,
  ShoppingBagIcon,
  TruckIcon,
} from './Icons';
import './EmptyState.css';

function renderEmptyIcon(icon) {
  if (icon === '📦') return <PackageIcon size={26} />;
  if (icon === '🛒') return <ShoppingBagIcon size={26} />;
  if (icon === '🛵') return <TruckIcon size={26} />;
  if (icon === '📍') return <MapPinIcon size={26} />;
  if (icon === '✅') return <CheckCircleIcon size={26} />;
  if (icon === '🔔') return <BellIcon size={26} />;
  return icon;
}

function EmptyState({
  icon = '📦',
  title = 'Nothing here yet',
  description,
  action,
  className = '',
}) {
  return (
    <div className={`empty-state ${className}`.trim()}>
      {icon && (
        <div className="empty-state-icon" aria-hidden="true">
          {renderEmptyIcon(icon)}
        </div>
      )}
      <h3 className="empty-state-title">{title}</h3>
      {description && <p className="empty-state-desc">{description}</p>}
      {action && <div className="empty-state-action">{action}</div>}
    </div>
  );
}

export default EmptyState;
