import { Link, useNavigate } from 'react-router-dom';
import DashboardShell from '../components/layout/DashboardShell';
import Badge from '../components/common/Badge';
import Button from '../components/common/Button';
import { ROLES, ROLE_LINKS } from '../constants/roles';
import { useShopkeeper } from '../context/ShopkeeperContext';
import { useShopkeeperAccess } from '../context/ShopAccessContext';

function ShopkeeperLayout() {
  const navigate = useNavigate();
  const shopkeeper = useShopkeeper();
  const shopAccess = useShopkeeperAccess();
  const availability = shopkeeper?.shopProfile?.availability || 'active';
  const unreadAlerts = (shopAccess?.shopStockAlerts || []).filter((a) => !a.read).length;

  const handleLogout = () => {
    if (shopAccess) {
      shopAccess.logoutShopkeeper();
    }
    navigate('/shopkeeper/login');
  };

  return (
    <DashboardShell
      portalName={shopkeeper?.shopProfile?.shopName || 'Shopkeeper Hub'}
      roleLabel="Shopkeeper"
      badgeVariant="neutral"
      accentColor="var(--color-shopkeeper)"
      accentBg="var(--color-shopkeeper-bg)"
      links={ROLE_LINKS[ROLES.SHOPKEEPER]}
      topbarRight={
        <>
          <Link to="/shopkeeper/notifications">
            <Badge variant={unreadAlerts > 0 ? 'warning' : 'neutral'}>
              Alerts: {unreadAlerts}
            </Badge>
          </Link>
          <Badge variant={availability === 'active' ? 'success' : 'neutral'}>
            Store Status: {availability === 'active' ? 'Active' : 'Offline'}
          </Badge>
          {shopAccess?.isShopkeeperAuthenticated && (
            <Button variant="secondary" size="sm" onClick={handleLogout}>
              Logout
            </Button>
          )}
        </>
      }
    />
  );
}

export default ShopkeeperLayout;
