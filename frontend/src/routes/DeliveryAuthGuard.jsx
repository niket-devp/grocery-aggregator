'use client';

import { useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import Card from '../components/common/Card';
import Button from '../components/common/Button';
import Notification from '../components/common/Notification';
import { useDelivery } from '../context/DeliveryContext';

function DeliveryAuthGuard({ children }) {
  const router = useRouter();
  const delivery = useDelivery();

  useEffect(() => {
    if (delivery?.deliveryHydrated && !delivery?.isDeliveryAuthenticated) {
      router.replace('/delivery/login');
    }
  }, [delivery?.deliveryHydrated, delivery?.isDeliveryAuthenticated, router]);

  if (!delivery?.deliveryHydrated || !delivery?.isDeliveryAuthenticated) {
    return null;
  }

  if (delivery.isDeliveryApproved) {
    return children;
  }

  const partner = delivery.loggedInPartner;
  const isPending = partner?.status === 'pending';
  const isInactive = partner?.status === 'inactive';

  const notifVariant = isInactive ? 'danger' : isPending ? 'warning' : 'info';
  const notifTitle = isInactive
    ? 'Partner Account Inactive'
    : isPending
      ? 'Waiting for Admin Approval'
      : 'Partner Registration Required';
  const notifMessage = isInactive
    ? `Your delivery partner account (${partner.email}) has been marked inactive by Admin.`
    : isPending
      ? `Your delivery partner request for ${partner.email} is still pending Admin verification.`
      : 'Submit your delivery partner request first. Once Admin approves your request, /delivery will unlock.';

  return (
    <div className="mx-auto max-w-[580px] px-4 py-12">
      <Card
        title="Delivery Partner Access Restricted"
        subtitle="Only delivery partners whose registration request has been fulfilled by Admin can access /delivery."
      >
        <div className="stack-md">
          <Notification
            variant={notifVariant}
            title={notifTitle}
            message={notifMessage}
          />

          <div className="row-wrap">
            <Link href="/delivery/register">
              <Button>Register as Delivery Partner</Button>
            </Link>
            <Link href="/">
              <Button variant="secondary">Back to Storefront</Button>
            </Link>
            <Button
              variant="ghost"
              onClick={() => {
                delivery.logoutDeliveryPartner();
                router.push('/delivery/login');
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

export default DeliveryAuthGuard;
