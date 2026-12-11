import { Link, Outlet } from 'react-router-dom';
import Card from '../components/common/Card';
import Button from '../components/common/Button';
import Notification from '../components/common/Notification';
import { useShopAccess } from '../context/ShopAccessContext';

function ShopAccessGuard() {
  const { isShopkeeperApproved, submittedRequest } = useShopAccess();

  if (isShopkeeperApproved) {
    return <Outlet />;
  }

  return (
    <div className="container" style={{ padding: '3rem 1rem', maxWidth: '580px' }}>
      <Card
        title="Shopkeeper Access Restricted"
        subtitle="Only shopkeepers whose registration request has been fulfilled by Admin can access /shopkeeper."
      >
        <div className="stack-md">
          <Notification
            variant={submittedRequest ? 'warning' : 'info'}
            title={
              submittedRequest
                ? 'Waiting for Admin Approval'
                : 'Shop Registration Required'
            }
            message={
              submittedRequest
                ? `Request for ${submittedRequest.owner} (${submittedRequest.city}) is currently pending Admin verification.`
                : 'Submit your shop details first. Once Admin approves your request, /shopkeeper will unlock.'
            }
          />

          <div className="row-wrap">
            <Link to="/register-shop">
              <Button>
                {submittedRequest ? 'View Request Status' : 'Register Your Shop'}
              </Button>
            </Link>
            <Link to="/">
              <Button variant="secondary">Back to Storefront</Button>
            </Link>
          </div>
        </div>
      </Card>
    </div>
  );
}

export default ShopAccessGuard;
