'use client';

import Link from 'next/link';
import PageHeader from '../../components/common/PageHeader';
import Card from '../../components/common/Card';
import Button from '../../components/common/Button';
import Notification from '../../components/common/Notification';
import EmptyState from '../../components/common/EmptyState';
import StatusBadge from '../../components/common/StatusBadge';
import { useCustomer } from '../../context/CustomerContext';
import { useShopkeeperAccess } from '../../context/ShopAccessContext';
import { useDelivery } from '../../context/DeliveryContext';

function CustomerNotificationsPage() {
  const {
    customer,
    isAuthenticated,
    customerNotifications,
    markCustomerNotificationRead,
    dismissCustomerNotification,
  } = useCustomer();
  const shopAccess = useShopkeeperAccess();
  const delivery = useDelivery();

  const userEmail = customer.email.toLowerCase();
  const shopNotifications = isAuthenticated
    ? (shopAccess?.notifications || []).filter(
        (notif) => !notif.recipientEmail || notif.recipientEmail === userEmail
      )
    : [];
  const deliveryNotifications = isAuthenticated
    ? (delivery?.partnerNotifications || []).filter(
        (notif) => !notif.recipientEmail || notif.recipientEmail === userEmail
      )
    : [];

  const allNotifications = [
    ...customerNotifications,
    ...deliveryNotifications,
    ...shopNotifications,
  ];

  if (!isAuthenticated && allNotifications.length === 0) {
    return (
      <div className="stack-lg">
        <PageHeader
          title="Notifications"
          subtitle="View out-of-stock product alerts or sign in for Shopkeeper and Delivery Partner approval updates."
        />
        <EmptyState
          icon="🔔"
          title="No notifications yet"
          description="Click Notify Me on any out-of-stock product to track restocks here, or sign in to view approval credentials."
          action={
            <div className="row-wrap">
              <Link href="/products">
                <Button variant="outline">Browse Products</Button>
              </Link>
              <Link href="/login?redirect=/notifications">
                <Button>Sign In</Button>
              </Link>
            </div>
          }
        />
      </div>
    );
  }

  return (
    <div className="stack-lg">
      <PageHeader
        title="Notifications"
        subtitle={
          isAuthenticated
            ? `Out-of-stock alerts and partner credentials for ${customer.email}`
            : 'Out-of-stock product alerts and notifications'
        }
      />

      {allNotifications.length > 0 ? (
        <div className="stack-md">
          {allNotifications.map((notif) => {
            if (notif.type === 'out_of_stock') {
              return (
                <Card
                  key={notif.id}
                  title={notif.title}
                  subtitle={`Requested on ${notif.createdAt}`}
                >
                  <div className="stack-md">
                    <Notification
                      variant="warning"
                      message={notif.message}
                      onDismiss={() => dismissCustomerNotification(notif.id)}
                    />

                    <div className="row-wrap">
                      <StatusBadge status="out_of_stock">Out of Stock</StatusBadge>
                      <StatusBadge status={notif.read ? 'neutral' : 'active'}>
                        {notif.read ? 'Read' : 'New'}
                      </StatusBadge>
                    </div>

                    <div className="row-wrap">
                      <Link href={`/products/${notif.productId}`}>
                        <Button size="sm">View Product</Button>
                      </Link>
                      {!notif.read && (
                        <Button
                          size="sm"
                          variant="secondary"
                          onClick={() => markCustomerNotificationRead(notif.id)}
                        >
                          Mark as Read
                        </Button>
                      )}
                    </div>
                  </div>
                </Card>
              );
            }

            const isDelivery = notif.type === 'delivery_approval';
            const loginRoute = isDelivery ? '/delivery/login' : '/shopkeeper/login';
            const loginLabel = isDelivery
              ? 'Sign In to Delivery Panel'
              : 'Sign In to Shopkeeper Panel';
            const roleTitle = isDelivery ? 'Delivery Partner' : 'Shopkeeper';

            return (
              <Card
                key={notif.id}
                title={notif.title}
                subtitle={`Received on ${notif.createdAt}`}
              >
                <div className="stack-md">
                  <Notification
                    variant="success"
                    message={notif.message}
                    onDismiss={() =>
                      isDelivery
                        ? delivery?.dismissPartnerNotification(notif.id)
                        : shopAccess?.dismissNotification(notif.id)
                    }
                  />

                  {notif.username && notif.password && (
                    <div className="stack-sm">
                      <div className="row-between">
                        <span className="text-muted">{roleTitle} Username</span>
                        <strong>{notif.username}</strong>
                      </div>
                      <div className="row-between">
                        <span className="text-muted">{roleTitle} Password</span>
                        <strong>{notif.password}</strong>
                      </div>
                      <div className="row-between">
                        <span className="text-muted">Status</span>
                        <StatusBadge status={notif.read ? 'neutral' : 'active'}>
                          {notif.read ? 'Read' : 'New'}
                        </StatusBadge>
                      </div>
                    </div>
                  )}

                  <div className="row-wrap">
                    <Link href={loginRoute}>
                      <Button size="sm">{loginLabel}</Button>
                    </Link>
                    {!notif.read && (
                      <Button
                        size="sm"
                        variant="secondary"
                        onClick={() =>
                          isDelivery
                            ? delivery?.markPartnerNotificationRead(notif.id)
                            : shopAccess?.markNotificationRead(notif.id)
                        }
                      >
                        Mark as Read
                      </Button>
                    )}
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      ) : (
        <EmptyState
          icon="🔔"
          title="No notifications yet"
          description="Out-of-stock alerts and Admin approval credentials for Shopkeeper or Delivery Partner will appear here."
          action={
            <div className="row-wrap">
              <Link href="/register-shop">
                <Button variant="outline">Register Your Shop</Button>
              </Link>
              <Link href="/delivery/register">
                <Button variant="outline">Register as Delivery Partner</Button>
              </Link>
            </div>
          }
        />
      )}
    </div>
  );
}

export default CustomerNotificationsPage;
