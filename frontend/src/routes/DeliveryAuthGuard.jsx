import { Link, Navigate, Outlet, useNavigate } from 'react-router-dom';
import Card from '../components/common/Card';
import Button from '../components/common/Button';
import Notification from '../components/common/Notification';
import { useDelivery } from '../context/DeliveryContext';

function DeliveryAuthGuard() {
  const navigate = useNavigate();
  const delivery = useDelivery();

  if (!delivery?.isDeliveryAuthenticated) {
    return <Navigate to="/delivery/login" replace />;
  }

  if (delivery.isDeliveryApproved) {
    return <Outlet />;
  }

  const partner = delivery.loggedInPartner;
  const isPending = partner?.status === 'pending';
  const isInactive = partner?.status === 'inactive';

  const notifVariant = isInactive ? 'danger' : isPending ? 'warning' : 'info';
  const notifTitle = isInactive
    ? 'Partner Account Inactive'
    : isPending
      ? 'Waiting for Admin Approval'
      : 'Partner Registration Required';
  const notifMessage = isInactive
    ? `Your delivery partner account (${partner.email}) has been marked inactive by Admin.`
    : isPending
      ? `Your delivery partner request for ${partner.email} is still pending Admin verification.`
      : 'Submit your delivery partner request first. Once Admin approves your request, /delivery will unlock.';

  return (
    <div className="container" style={{ padding: '3rem 1rem', maxWidth: '580px' }}>
      <Card
        title="Delivery Partner Access Restricted"
        subtitle="Only delivery partners whose registration request has been fulfilled by Admin can access /delivery."
      >
        <div className="stack-md">
          <Notification
            variant={notifVariant}
            title={notifTitle}
            message={notifMessage}
          />

          <div className="row-wrap">
            <Link to="/delivery/register">
              <Button>Register as Delivery Partner</Button>
            </Link>
            <Link to="/">
              <Button variant="secondary">Back to Storefront</Button>
            </Link>
            <Button
              variant="ghost"
              onClick={() => {
                delivery.logoutDeliveryPartner();
                navigate('/delivery/login');
              }}
            >
              Try Another Account
            </Button>
          </div>
        </div>
      </Card>
    </div>
  );
}

export default DeliveryAuthGuard;
