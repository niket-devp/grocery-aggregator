import DashboardShell from '../components/layout/DashboardShell';
import Badge from '../components/common/Badge';
import { ROLES, ROLE_LINKS } from '../constants/roles';

function AdminLayout() {
  return (
    <DashboardShell
      portalName="FreshCart Admin"
      roleLabel="Admin"
      badgeVariant="info"
      accentColor="var(--color-admin)"
      accentBg="var(--color-admin-bg)"
      links={ROLE_LINKS[ROLES.ADMIN]}
      topbarRight={<Badge variant="warning">Low-Stock Alerts: 0</Badge>}
    />
  );
}

export default AdminLayout;
