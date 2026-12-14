import { useNavigate } from 'react-router-dom';
import DashboardShell from '../components/layout/DashboardShell';
import Badge from '../components/common/Badge';
import Button from '../components/common/Button';
import { ROLES, ROLE_LINKS } from '../constants/roles';
import { useDelivery } from '../context/DeliveryContext';

function DeliveryLayout() {
  const navigate = useNavigate();
  const delivery = useDelivery();
  const availability = delivery?.partnerProfile?.availability || 'available';

  const handleLogout = () => {
    delivery?.logoutDeliveryPartner();
    navigate('/delivery/login');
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
    />
  );
}

export default DeliveryLayout;
