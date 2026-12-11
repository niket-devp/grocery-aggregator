import DashboardShell from '../components/layout/DashboardShell';
import Badge from '../components/common/Badge';
import { ROLES, ROLE_LINKS } from '../constants/roles';

function ShopkeeperLayout() {
  return (
    <DashboardShell
      portalName="Shopkeeper Hub"
      roleLabel="Shopkeeper"
      badgeVariant="neutral"
      accentColor="var(--color-shopkeeper)"
      accentBg="var(--color-shopkeeper-bg)"
      links={ROLE_LINKS[ROLES.SHOPKEEPER]}
      topbarRight={<Badge variant="success">Store Status: Active</Badge>}
    />
  );
}

export default ShopkeeperLayout;
