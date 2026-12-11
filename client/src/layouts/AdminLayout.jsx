import { Link } from 'react-router-dom';
import DashboardShell from '../components/layout/DashboardShell';
import Badge from '../components/common/Badge';
import Button from '../components/common/Button';
import { ROLES, ROLE_LINKS } from '../constants/roles';
import { useAdmin } from '../context/AdminContext';

function AdminLayout() {
  const admin = useAdmin();
  const alertCount = admin ? admin.lowStockAlerts.length : 0;

  return (
    <DashboardShell
      portalName="FreshCart Admin"
      roleLabel="Admin"
      badgeVariant="info"
      accentColor="var(--color-admin)"
      accentBg="var(--color-admin-bg)"
      links={ROLE_LINKS[ROLES.ADMIN]}
      topbarRight={
        <>
          <Link to="/admin/notifications">
            <Badge variant={alertCount > 0 ? 'warning' : 'neutral'}>
              Low-Stock Alerts: {alertCount}
            </Badge>
          </Link>
          <Link to="/admin/login">
            <Button variant="secondary" size="sm">
              Admin Login
            </Button>
          </Link>
        </>
      }
    />
  );
}

export default AdminLayout;
