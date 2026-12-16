import DeliveryAuthGuard from '../../../routes/DeliveryAuthGuard';
import DeliveryLayout from '../../../layouts/DeliveryLayout';

export default function DeliveryProtectedLayout({ children }) {
  return (
    <DeliveryAuthGuard>
      <DeliveryLayout>{children}</DeliveryLayout>
    </DeliveryAuthGuard>
  );
}
