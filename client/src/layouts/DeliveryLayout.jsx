import DashboardShell from '../components/layout/DashboardShell';
import Badge from '../components/common/Badge';
import { ROLES, ROLE_LINKS } from '../constants/roles';

function DeliveryLayout() {
  return (
    <DashboardShell
      portalName="Delivery Partner"
      roleLabel="Delivery"
      badgeVariant="warning"
      accentColor="var(--color-delivery)"
      accentBg="#ffedd5"
      links={ROLE_LINKS[ROLES.DELIVERY]}
      topbarRight={<Badge variant="success">Status: Available</Badge>}
    />
  );
}

export default DeliveryLayout;
