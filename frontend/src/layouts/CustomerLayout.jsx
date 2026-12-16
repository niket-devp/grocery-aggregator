'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { ROLES, ROLE_LINKS } from '../constants/roles';
import Button from '../components/common/Button';
import ThemeToggle from '../components/common/ThemeToggle';
import { BellIcon, BrandLogoIcon, ShoppingBagIcon, UserIcon } from '../components/common/Icons';
import Header from '../components/layout/Header';
import Footer from '../components/layout/Footer';
import PincodeBar from '../components/domain/PincodeBar';
import { PincodeProvider } from '../context/PincodeContext';
import { CustomerProvider, useCustomer } from '../context/CustomerContext';
import { useShopkeeperAccess } from '../context/ShopAccessContext';
import { useDelivery } from '../context/DeliveryContext';
import './CustomerLayout.css';

const FOOTER_PORTAL_LINKS = [
  { label: 'Register Your Shop', to: '/register-shop' },
  { label: 'Register as Delivery Partner', to: '/delivery/register' },
];

function isCustomerLinkActive(pathname, to) {
  if (to === '/') return pathname === '/';
  return pathname === to || pathname.startsWith(`${to}/`);
}

function CustomerLayoutContent({ children }) {
  const pathname = usePathname() || '/';
  const {
    customer,
    isAuthenticated,
    logoutCustomer,
    cartTotals,
    customerNotifications,
  } = useCustomer();
  const shopAccess = useShopkeeperAccess();
  const delivery = useDelivery();
  const userEmail = customer.email.toLowerCase();
  const shopUnreadCount = isAuthenticated
    ? (shopAccess?.notifications || []).filter(
        (n) => !n.read && (!n.recipientEmail || n.recipientEmail === userEmail)
      ).length
    : 0;
  const deliveryUnreadCount = isAuthenticated
    ? (delivery?.partnerNotifications || []).filter(
        (n) => !n.read && (!n.recipientEmail || n.recipientEmail === userEmail)
      ).length
    : 0;
  const customerUnreadCount = customerNotifications.filter((n) => !n.read).length;
  const unreadCount = shopUnreadCount + deliveryUnreadCount + customerUnreadCount;

  return (
    <div className="customer-shell">
      <Header
        contained
        leftSlot={
          <Link href="/" className="customer-brand">
            <BrandLogoIcon size={26} />
            <span>FreshCart</span>
            <span className="customer-brand-tag">10-min Delivery</span>
          </Link>
        }
        centerSlot={
          <nav className="customer-nav" aria-label="Customer navigation">
            {ROLE_LINKS[ROLES.CUSTOMER].map((item) => (
              <Link
                key={item.to}
                href={item.to}
                className={`customer-nav-link ${isCustomerLinkActive(pathname, item.to) ? 'active' : ''}`.trim()}
              >
                {item.label}
              </Link>
            ))}
          </nav>
        }
        rightSlot={
          <>
            <ThemeToggle />
            <Link href="/cart">
              <Button variant="outline" size="sm">
                <ShoppingBagIcon size={15} />
                <span>Cart ({cartTotals.itemCount})</span>
              </Button>
            </Link>
            {(isAuthenticated || unreadCount > 0) && (
              <Link href="/notifications">
                <Button variant="secondary" size="sm">
                  <BellIcon size={15} />
                  <span>Alerts ({unreadCount})</span>
                </Button>
              </Link>
            )}
            {isAuthenticated ? (
              <>
                <Link href="/profile">
                  <Button variant="secondary" size="sm">
                    <UserIcon size={15} />
                    <span>{customer.name.split(' ')[0]}</span>
                  </Button>
                </Link>
                <Button variant="ghost" size="sm" onClick={logoutCustomer}>
                  Logout
                </Button>
              </>
            ) : (
              <>
                <Link href="/login">
                  <Button variant="secondary" size="sm">
                    Login
                  </Button>
                </Link>
                <Link href="/register">
                  <Button variant="primary" size="sm">
                    Register
                  </Button>
                </Link>
              </>
            )}
          </>
        }
      />

      <PincodeBar />

      <main className="customer-main">
        <div className="container">{children}</div>
      </main>

      <Footer brandText="FreshCart Grocery Aggregator" links={FOOTER_PORTAL_LINKS} />
    </div>
  );
}

function CustomerLayout({ children }) {
  return (
    <PincodeProvider>
      <CustomerProvider>
        <CustomerLayoutContent>{children}</CustomerLayoutContent>
      </CustomerProvider>
    </PincodeProvider>
  );
}

export default CustomerLayout;
