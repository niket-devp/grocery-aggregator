'use client';

import { useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import Card from '../components/common/Card';
import Button from '../components/common/Button';
import Notification from '../components/common/Notification';
import { useShopAccess } from '../context/ShopAccessContext';

function ShopAccessGuard({ children }) {
  const router = useRouter();
  const {
    isShopkeeperAuthenticated,
    isShopkeeperApproved,
    shopHydrated,
    loggedInShop,
    logoutShopkeeper,
  } = useShopAccess();

  useEffect(() => {
    if (shopHydrated && !isShopkeeperAuthenticated) {
      router.replace('/shopkeeper/login');
    }
  }, [shopHydrated, isShopkeeperAuthenticated, router]);

  if (!shopHydrated || !isShopkeeperAuthenticated) {
    return null;
  }

  if (isShopkeeperApproved) {
    return children;
  }

  const isPending = loggedInShop?.status === 'pending';
  const isInactive = loggedInShop?.status === 'inactive';

  const notifVariant = isInactive ? 'danger' : isPending ? 'warning' : 'info';
  const notifTitle = isInactive
    ? 'Store Inactive'
    : isPending
      ? 'Waiting for Admin Approval'
      : 'Shop Registration Required';
  const notifMessage = isInactive
    ? `Your shop account (${loggedInShop.email}) has been marked inactive by Admin.`
    : isPending
      ? `Your shop request for ${loggedInShop.email} is still pending Admin verification.`
      : 'Submit your shop details first. Once Admin approves your request, /shopkeeper will unlock.';

  return (
    <div className="mx-auto max-w-[580px] px-4 py-12">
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
            <Link href="/register-shop">
              <Button>Register Your Shop</Button>
            </Link>
            <Link href="/">
              <Button variant="secondary">Back to Storefront</Button>
            </Link>
            <Button
              variant="ghost"
              onClick={() => {
                logoutShopkeeper();
                router.push('/shopkeeper/login');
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
