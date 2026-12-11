import { Link } from 'react-router-dom';
import PageHeader from '../../components/common/PageHeader';
import Card from '../../components/common/Card';
import Button from '../../components/common/Button';
import Notification from '../../components/common/Notification';
import EmptyState from '../../components/common/EmptyState';
import StatusBadge from '../../components/common/StatusBadge';
import { useCustomer } from '../../context/CustomerContext';
import { useShopkeeperAccess } from '../../context/ShopAccessContext';

function CustomerNotificationsPage() {
  const { customer, isAuthenticated } = useCustomer();
  const shopAccess = useShopkeeperAccess();

  if (!isAuthenticated) {
    return (
      <div className="stack-lg">
        <PageHeader
          title="Notifications"
          subtitle="Sign in to view shop approval updates and Shopkeeper login credentials."
        />
        <EmptyState
          icon="🔔"
          title="Sign in to view your notifications"
          description="Shopkeeper approval credentials are delivered directly to your account notifications."
          action={
            <Link to="/login?redirect=/notifications">
              <Button>Sign In</Button>
            </Link>
          }
        />
      </div>
    );
  }

  const userEmail = customer.email.toLowerCase();
  const userNotifications = (shopAccess?.notifications || []).filter(
    (notif) => !notif.recipientEmail || notif.recipientEmail === userEmail
  );

  return (
    <div className="stack-lg">
      <PageHeader
        title="Notifications"
        subtitle={`Updates and shopkeeper credentials for ${customer.email}`}
      />

      {userNotifications.length > 0 ? (
        <div className="stack-md">
          {userNotifications.map((notif) => (
            <Card key={notif.id} title={notif.title} subtitle={`Received on ${notif.createdAt}`}>
              <div className="stack-md">
                <Notification
                  variant="success"
                  message={notif.message}
                  onDismiss={() => shopAccess?.dismissNotification(notif.id)}
                />

                {notif.username && notif.password && (
                  <div className="stack-sm">
                    <div className="row-between">
                      <span className="text-muted">Shopkeeper Username</span>
                      <strong>{notif.username}</strong>
                    </div>
                    <div className="row-between">
                      <span className="text-muted">Shopkeeper Password</span>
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
                  <Link to="/shopkeeper/login">
                    <Button size="sm">Sign In to Shopkeeper Panel</Button>
                  </Link>
                  {!notif.read && (
                    <Button
                      size="sm"
                      variant="secondary"
                      onClick={() => shopAccess?.markNotificationRead(notif.id)}
                    >
                      Mark as Read
                    </Button>
                  )}
                </div>
              </div>
            </Card>
          ))}
        </div>
      ) : (
        <EmptyState
          icon="🔔"
          title="No notifications yet"
          description="When Admin approves your shop registration, your Shopkeeper username and password will appear here."
          action={
            <Link to="/register-shop">
              <Button variant="outline">Register Your Shop</Button>
            </Link>
          }
        />
      )}
    </div>
  );
}

export default CustomerNotificationsPage;
