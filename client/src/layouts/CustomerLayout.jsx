import { Link, NavLink, Outlet } from 'react-router-dom';
import { ROLES, ROLE_LINKS } from '../constants/roles';
import Button from '../components/common/Button';
import ThemeToggle from '../components/common/ThemeToggle';
import Header from '../components/layout/Header';
import Footer from '../components/layout/Footer';
import PincodeBar from '../components/domain/PincodeBar';
import { PincodeProvider } from '../context/PincodeContext';
import { CustomerProvider, useCustomer } from '../context/CustomerContext';
import { useShopkeeperAccess } from '../context/ShopAccessContext';
import './CustomerLayout.css';

const FOOTER_PORTAL_LINKS = [
  { label: 'Register Your Shop', to: '/register-shop' },
];

function CustomerLayoutContent() {
  const { customer, isAuthenticated, logoutCustomer, cartTotals } = useCustomer();
  const shopAccess = useShopkeeperAccess();
  const unreadCount = isAuthenticated
    ? (shopAccess?.notifications || []).filter(
        (n) => !n.read && (!n.recipientEmail || n.recipientEmail === customer.email.toLowerCase())
      ).length
    : 0;

  return (
    <div className="customer-shell">
      <Header
        contained
        leftSlot={
          <Link to="/" className="customer-brand">
            <span>FreshCart</span>
            <span className="customer-brand-tag">10-min Delivery</span>
          </Link>
        }
        centerSlot={
          <nav className="customer-nav" aria-label="Customer navigation">
            {ROLE_LINKS[ROLES.CUSTOMER].map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.to === '/'}
                className={({ isActive }) =>
                  `customer-nav-link ${isActive ? 'active' : ''}`.trim()
                }
              >
                {item.label}
              </NavLink>
            ))}
          </nav>
        }
        rightSlot={
          <>
            <ThemeToggle />
            <Link to="/cart">
              <Button variant="outline" size="sm">
                Cart ({cartTotals.itemCount})
              </Button>
            </Link>
            {isAuthenticated ? (
              <>
                <Link to="/notifications">
                  <Button variant="outline" size="sm">
                    Alerts ({unreadCount})
                  </Button>
                </Link>
                <Link to="/profile">
                  <Button variant="secondary" size="sm">
                    {customer.name.split(' ')[0]}
                  </Button>
                </Link>
                <Button variant="ghost" size="sm" onClick={logoutCustomer}>
                  Logout
                </Button>
              </>
            ) : (
              <>
                <Link to="/login">
                  <Button variant="secondary" size="sm">
                    Login
                  </Button>
                </Link>
                <Link to="/register">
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
        <div className="container">
          <Outlet />
        </div>
      </main>

      <Footer brandText="FreshCart Grocery Aggregator" links={FOOTER_PORTAL_LINKS} />
    </div>
  );
}

function CustomerLayout() {
  return (
    <PincodeProvider>
      <CustomerProvider>
        <CustomerLayoutContent />
      </CustomerProvider>
    </PincodeProvider>
  );
}

export default CustomerLayout;
