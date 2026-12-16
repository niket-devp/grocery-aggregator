'use client';

import {
  AlertOctagonIcon,
  AlertTriangleIcon,
  CheckCircleIcon,
  InfoIcon,
} from './Icons';
import './Notification.css';

const VARIANT_ICON = {
  info: <InfoIcon size={18} />,
  success: <CheckCircleIcon size={18} />,
  warning: <AlertTriangleIcon size={18} />,
  danger: <AlertOctagonIcon size={18} />,
};

function Notification({
  title,
  message,
  variant = 'info',
  timestamp,
  action,
  onDismiss,
  className = '',
}) {
  const ariaRole = variant === 'danger' || variant === 'warning' ? 'alert' : 'status';

  return (
    <div role={ariaRole} className={`notification notification-${variant} ${className}`.trim()}>
      <span className="notification-icon" aria-hidden="true">
        {VARIANT_ICON[variant] || VARIANT_ICON.info}
      </span>

      <div className="notification-body">
        {title && <p className="notification-title">{title}</p>}
        {message && <p className="notification-message">{message}</p>}
        {timestamp && <p className="notification-meta">{timestamp}</p>}
      </div>

      {(action || onDismiss) && (
        <div className="notification-actions">
          {action}
          {onDismiss && (
            <button
              type="button"
              className="notification-dismiss"
              onClick={onDismiss}
              aria-label="Dismiss notification"
            >
              ×
            </button>
          )}
        </div>
      )}
    </div>
  );
}

export default Notification;
