import { Link, Navigate, Outlet, useNavigate } from 'react-router-dom';
import Card from '../components/common/Card';
import Button from '../components/common/Button';
import Notification from '../components/common/Notification';
import { useShopAccess } from '../context/ShopAccessContext';

function ShopAccessGuard() {
  const navigate = useNavigate();
  const {
    isShopkeeperAuthenticated,
    isShopkeeperApproved,
    loggedInShop,
    logoutShopkeeper,
  } = useShopAccess();

  if (!isShopkeeperAuthenticated) {
    return <Navigate to="/shopkeeper/login" replace />;
  }

  if (isShopkeeperApproved) {
    return <Outlet />;
  }

  const isPending = loggedInShop?.status === 'pending';
  const isDeactive = loggedInShop?.status === 'deactive';

  const notifVariant = isDeactive ? 'danger' : isPending ? 'warning' : 'info';
  const notifTitle = isDeactive
    ? 'Store Deactivated'
    : isPending
      ? 'Waiting for Admin Approval'
      : 'Shop Registration Required';
  const notifMessage = isDeactive
    ? `Your shop account (${loggedInShop.email}) has been marked deactive by Admin.`
    : isPending
      ? `Your shop request for ${loggedInShop.email} is still pending Admin verification.`
      : 'Submit your shop details first. Once Admin approves your request, /shopkeeper will unlock.';

  return (
    <div className="container" style={{ padding: '3rem 1rem', maxWidth: '580px' }}>
      <Card
        title="Shopkeeper Access Restricted"
        subtitle="Only shopkeepers whose registration request has been fulfilled by Admin can access /shopkeeper."
      >
        <div className="stack-md">
          <Notification
            variant={notifVariant}
            title={notifTitle}
            message={notifMessage}
          />

          <div className="row-wrap">
            <Link to="/register-shop">
              <Button>Register Your Shop</Button>
            </Link>
            <Link to="/">
              <Button variant="secondary">Back to Storefront</Button>
            </Link>
            <Button
              variant="ghost"
              onClick={() => {
                logoutShopkeeper();
                navigate('/shopkeeper/login');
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

export default ShopAccessGuard;
