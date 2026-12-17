'use client';

import { useState } from 'react';
import Link from 'next/link';
import Button from '../common/Button';
import StatusBadge from '../common/StatusBadge';
import {
  AlertOctagonIcon,
  AlertTriangleIcon,
  BellIcon,
  KeyIcon,
  PackageIcon,
  StoreIcon,
  TruckIcon,
} from '../common/Icons';
import './NotificationTypeCard.css';

function resolveNotificationCategory(notif) {
  const type = String(notif?.type || '').toLowerCase();
  if (
    type === 'shopkeeper_credentials' ||
    type === 'shop_approval' ||
    type === 'delivery_approval' ||
    Boolean(notif?.username && notif?.password)
  ) {
    return 'credentials';
  }
  if (type === 'shop_status_update' || type === 'delivery_status_update') {
    return 'status_update';
  }
  if (type === 'low_stock_alert' || type === 'out_of_stock') {
    return 'stock_alert';
  }
  return 'general';
}

function NotificationTypeCard({
  notif,
  portal = 'customer',
  onMarkRead,
  onDismiss,
  markReadLabel = 'Mark as Read',
}) {
  const [copiedField, setCopiedField] = useState('');
  const category = resolveNotificationCategory(notif);
  const readBadge = (
    <StatusBadge status={notif.read ? 'neutral' : 'active'}>
      {notif.read ? 'Read' : 'New'}
    </StatusBadge>
  );

  const handleCopy = async (field, value) => {
    try {
      await navigator.clipboard?.writeText(String(value || ''));
      setCopiedField(field);
      setTimeout(() => setCopiedField(''), 1500);
    } catch {
      // Clipboard may be unavailable in test/restricted browsers
    }
  };

  if (category === 'credentials') {
    const isDelivery = notif.type === 'delivery_approval';
    const roleTitle = isDelivery ? 'Delivery Partner' : 'Shopkeeper';
    const loginRoute = isDelivery ? '/delivery/login' : '/shopkeeper/login';
    const loginLabel = isDelivery
      ? 'Sign In to Delivery Panel'
      : 'Sign In to Shopkeeper Panel';

    return (
      <article
        data-notification-layout="credentials"
        className={`notif-card notif-card--credentials ${notif.read ? '' : 'is-unread'}`.trim()}
      >
        <div className="notif-card-header">
          <div className="notif-card-heading">
            <span className="notif-card-icon" aria-hidden="true">
              <KeyIcon size={18} />
            </span>
            <div>
              <span className="notif-card-kicker">{roleTitle} Approval &amp; Login Credentials</span>
              <h3 className="notif-card-title">{notif.title}</h3>
              {notif.createdAt && <p className="notif-card-meta">Issued on {notif.createdAt}</p>}
            </div>
          </div>
          <div className="notif-card-header-right">
            <StatusBadge status="active">Approved</StatusBadge>
            {readBadge}
            {notif.read && onDismiss && (
              <button
                type="button"
                className="notif-card-dismiss"
                onClick={onDismiss}
                aria-label="Dismiss notification"
              >
                ×
              </button>
            )}
          </div>
        </div>

        <p className="notif-card-message">{notif.message}</p>

        {notif.username && notif.password && (
          <div className="notif-credentials-vault">
            <div className="notif-credential-field">
              <div>
                <span className="notif-credential-label">{roleTitle} Username</span>
                <strong className="notif-credential-value">{notif.username}</strong>
              </div>
              <Button
                size="sm"
                variant="outline"
                onClick={() => handleCopy('username', notif.username)}
              >
                {copiedField === 'username' ? 'Copied' : 'Copy'}
              </Button>
            </div>
            <div className="notif-credential-field">
              <div>
                <span className="notif-credential-label">{roleTitle} Password</span>
                <strong className="notif-credential-value">{notif.password}</strong>
              </div>
              <Button
                size="sm"
                variant="outline"
                onClick={() => handleCopy('password', notif.password)}
              >
                {copiedField === 'password' ? 'Copied' : 'Copy'}
              </Button>
            </div>
          </div>
        )}

        <p className="notif-credentials-hint">
          {isDelivery
            ? 'Use these generated credentials to access your Delivery Partner portal.'
            : 'Your account has been upgraded to Shopkeeper. Use ONLY this Username and Password to sign in at /shopkeeper/login.'}
        </p>

        <div className="notif-card-footer">
          <div className="row-wrap">
            {portal !== 'shopkeeper' && (
              <Link href={loginRoute}>
                <Button size="sm">{loginLabel}</Button>
              </Link>
            )}
            {portal === 'shopkeeper' && (
              <Link href="/shopkeeper">
                <Button size="sm">Open Shopkeeper Dashboard</Button>
              </Link>
            )}
            {!notif.read && onMarkRead && (
              <Button size="sm" variant="secondary" onClick={onMarkRead}>
                {markReadLabel}
              </Button>
            )}
          </div>
        </div>
      </article>
    );
  }

  if (category === 'status_update') {
    const isDelivery = notif.type === 'delivery_status_update';
    const nextStatus = notif.shopStatus || notif.status || 'pending';
    const prevStatus = notif.previousStatus || '';
    const statusClass =
      nextStatus === 'active'
        ? 'status-active'
        : nextStatus === 'inactive'
          ? 'status-inactive'
          : 'status-pending';

    return (
      <article
        data-notification-layout="status_update"
        className={`notif-card notif-card--status ${statusClass} ${notif.read ? '' : 'is-unread'}`.trim()}
      >
        <div className="notif-card-header">
          <div className="notif-card-heading">
            <span className="notif-card-icon" aria-hidden="true">
              {isDelivery ? <TruckIcon size={18} /> : <StoreIcon size={18} />}
            </span>
            <div>
              <span className="notif-card-kicker">
                {isDelivery ? 'Delivery Partner Status Update' : 'Shop Status Update'}
              </span>
              <h3 className="notif-card-title">{notif.title}</h3>
              {notif.createdAt && <p className="notif-card-meta">Updated on {notif.createdAt}</p>}
            </div>
          </div>
          <div className="notif-card-header-right">
            <StatusBadge status={nextStatus} />
            {readBadge}
            {notif.read && onDismiss && (
              <button
                type="button"
                className="notif-card-dismiss"
                onClick={onDismiss}
                aria-label="Dismiss notification"
              >
                ×
              </button>
            )}
          </div>
        </div>

        <div className="notif-status-strip">
          {notif.shopName && (
            <span>
              Store: <strong>{notif.shopName}</strong>
            </span>
          )}
          {prevStatus && (
            <>
              <StatusBadge status={prevStatus} />
              <span className="notif-status-arrow" aria-hidden="true">
                →
              </span>
            </>
          )}
          <StatusBadge status={nextStatus} />
        </div>

        <p className="notif-card-message">{notif.message}</p>

        <div className="notif-card-footer">
          <div className="row-wrap">
            {nextStatus === 'active' && (
              <Link href={portal === 'shopkeeper' ? '/shopkeeper' : '/shopkeeper/login'}>
                <Button size="sm">
                  {portal === 'shopkeeper' ? 'Go to Dashboard' : 'Sign In to Shopkeeper Panel'}
                </Button>
              </Link>
            )}
            {nextStatus !== 'active' && portal !== 'shopkeeper' && (
              <Link href="/register-shop">
                <Button size="sm" variant="outline">
                  View Store Application
                </Button>
              </Link>
            )}
            {!notif.read && onMarkRead && (
              <Button size="sm" variant="secondary" onClick={onMarkRead}>
                {markReadLabel}
              </Button>
            )}
          </div>
        </div>
      </article>
    );
  }

  if (category === 'stock_alert') {
    const isOutOfStock = notif.type === 'out_of_stock' || notif.status === 'out_of_stock' || Number(notif.stock) <= 0;
    const hasMetrics = notif.stock !== null && notif.stock !== undefined;

    return (
      <article
        data-notification-layout="stock_alert"
        className={`notif-card notif-card--stock ${isOutOfStock ? 'stock-danger' : ''} ${notif.read ? '' : 'is-unread'}`.trim()}
      >
        <div className="notif-card-header">
          <div className="notif-card-heading">
            <span className="notif-card-icon" aria-hidden="true">
              {isOutOfStock ? <AlertOctagonIcon size={18} /> : <AlertTriangleIcon size={18} />}
            </span>
            <div>
              <span className="notif-card-kicker">
                {notif.type === 'out_of_stock' ? 'Customer Stock Watchlist' : 'Low-Stock Inventory Alert'}
              </span>
              <h3 className="notif-card-title">{notif.title}</h3>
              {notif.createdAt && <p className="notif-card-meta">Received on {notif.createdAt}</p>}
            </div>
          </div>
          <div className="notif-card-header-right">
            <StatusBadge status={isOutOfStock ? 'out_of_stock' : 'low_stock'}>
              {isOutOfStock ? 'Out of Stock' : 'Low Stock'}
            </StatusBadge>
            {readBadge}
            {notif.read && onDismiss && (
              <button
                type="button"
                className="notif-card-dismiss"
                onClick={onDismiss}
                aria-label="Dismiss notification"
              >
                ×
              </button>
            )}
          </div>
        </div>

        {(hasMetrics || notif.shopName || notif.productName) && (
          <div className="notif-stock-metrics">
            {notif.productName && (
              <div className="notif-stock-metric">
                <span className="notif-stock-metric-label">Product</span>
                <span className="notif-stock-metric-value">{notif.productName}</span>
              </div>
            )}
            {notif.shopName && (
              <div className="notif-stock-metric">
                <span className="notif-stock-metric-label">Store</span>
                <span className="notif-stock-metric-value">{notif.shopName}</span>
              </div>
            )}
            {hasMetrics && (
              <div className="notif-stock-metric">
                <span className="notif-stock-metric-label">Remaining Stock</span>
                <span className="notif-stock-metric-value">{notif.stock} units</span>
              </div>
            )}
            {notif.threshold !== null && notif.threshold !== undefined && (
              <div className="notif-stock-metric">
                <span className="notif-stock-metric-label">Alert Threshold</span>
                <span className="notif-stock-metric-value">{notif.threshold} units</span>
              </div>
            )}
          </div>
        )}

        <p className="notif-card-message">{notif.message}</p>

        <div className="notif-card-footer">
          <div className="row-wrap">
            {portal === 'shopkeeper' ? (
              <Link href="/shopkeeper/inventory">
                <Button size="sm" variant="outline">
                  Update Stock
                </Button>
              </Link>
            ) : (
              notif.productId && (
                <Link href={`/products/${notif.productId}`}>
                  <Button size="sm">View Product</Button>
                </Link>
              )
            )}
            {!notif.read && onMarkRead && (
              <Button size="sm" variant="secondary" onClick={onMarkRead}>
                {markReadLabel}
              </Button>
            )}
          </div>
        </div>
      </article>
    );
  }

  return (
    <article
      data-notification-layout="general"
      className={`notif-card notif-card--general ${notif.read ? '' : 'is-unread'}`.trim()}
    >
      <div className="notif-card-header">
        <div className="notif-card-heading">
          <span className="notif-card-icon" aria-hidden="true">
            {notif.type === 'delivery_request' ? <PackageIcon size={18} /> : <BellIcon size={18} />}
          </span>
          <div>
            <span className="notif-card-kicker">Platform Notification</span>
            <h3 className="notif-card-title">{notif.title}</h3>
            {notif.createdAt && <p className="notif-card-meta">Received on {notif.createdAt}</p>}
          </div>
        </div>
        <div className="notif-card-header-right">
          {readBadge}
          {notif.read && onDismiss && (
            <button
              type="button"
              className="notif-card-dismiss"
              onClick={onDismiss}
              aria-label="Dismiss notification"
            >
              ×
            </button>
          )}
        </div>
      </div>

      <p className="notif-card-message">{notif.message}</p>

      {!notif.read && onMarkRead && (
        <div className="notif-card-footer">
          <Button size="sm" variant="secondary" onClick={onMarkRead}>
            {markReadLabel}
          </Button>
        </div>
      )}
    </article>
  );
}

export default NotificationTypeCard;
