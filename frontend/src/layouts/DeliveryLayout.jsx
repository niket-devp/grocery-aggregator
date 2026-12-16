'use client';

import { useRouter } from 'next/navigation';
import DashboardShell from '../components/layout/DashboardShell';
import Badge from '../components/common/Badge';
import Button from '../components/common/Button';
import { ROLES, ROLE_LINKS } from '../constants/roles';
import { useDelivery } from '../context/DeliveryContext';

function DeliveryLayout({ children }) {
  const router = useRouter();
  const delivery = useDelivery();
  const availability = delivery?.partnerProfile?.availability || 'available';

  const handleLogout = () => {
    delivery?.logoutDeliveryPartner();
    router.push('/delivery/login');
  };

  return (
    <DashboardShell
      portalName="Delivery Partner"
      roleLabel="Delivery"
      badgeVariant="warning"
      accentColor="var(--color-delivery)"
      accentBg="var(--color-delivery-bg)"
      links={ROLE_LINKS[ROLES.DELIVERY]}
      topbarRight={
        <>
          <Badge variant={availability === 'available' ? 'success' : 'neutral'}>
            Status: {availability === 'available' ? 'Available' : 'Offline'}
          </Badge>
          {delivery?.isDeliveryAuthenticated && (
            <Button variant="secondary" size="sm" onClick={handleLogout}>
              Logout
            </Button>
          )}
        </>
      }
    >
      {children}
    </DashboardShell>
  );
}

export default DeliveryLayout;
