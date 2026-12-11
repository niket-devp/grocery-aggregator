import { Link, NavLink, Outlet } from 'react-router-dom';
import { ROLES, ROLE_LINKS } from '../constants/roles';
import Button from '../components/common/Button';
import './CustomerLayout.css';

function CustomerLayout() {
  return (
    <div className="customer-shell">
      <header className="customer-header">
        <div className="container customer-header-inner">
          <Link to="/" className="customer-brand">
            <span>FreshCart</span>
            <span className="customer-brand-tag">10-min Delivery</span>
          </Link>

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

          <div className="customer-actions">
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
          </div>
        </div>
      </header>

      <main className="customer-main">
        <div className="container">
          <Outlet />
        </div>
      </main>

      <footer className="customer-footer">
        <div className="container row-between">
          <span>FreshCart Grocery Aggregator</span>
          <div className="row-wrap">
            <Link to="/shopkeeper">Shopkeeper Portal</Link>
            <Link to="/delivery">Delivery Portal</Link>
            <Link to="/admin">Admin Portal</Link>
          </div>
        </div>
      </footer>
    </div>
  );
}

export default CustomerLayout;
