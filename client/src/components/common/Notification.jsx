import './Notification.css';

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
