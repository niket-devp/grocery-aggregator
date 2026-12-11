import { useState } from 'react';
import { Link, NavLink, Outlet } from 'react-router-dom';
import Badge from '../common/Badge';
import './DashboardShell.css';

function DashboardShell({
  portalName,
  roleLabel,
  badgeVariant = 'info',
  accentColor,
  accentBg,
  links,
  topbarRight,
}) {
  const [menuOpen, setMenuOpen] = useState(false);

  const shellStyle = {
    '--portal-accent': accentColor,
    '--portal-accent-bg': accentBg,
  };

  return (
    <div className="portal-shell" style={shellStyle}>
      <div
        className={`portal-backdrop ${menuOpen ? 'open' : ''}`}
        onClick={() => setMenuOpen(false)}
      />

      <aside className={`portal-sidebar ${menuOpen ? 'open' : ''}`}>
        <div className="portal-brand">
          <span className="portal-brand-title">{portalName}</span>
          <Badge variant={badgeVariant}>{roleLabel}</Badge>
        </div>

        <nav className="portal-nav" aria-label={`${roleLabel} navigation`}>
          {links.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.to.split('/').length <= 2}
              className={({ isActive }) =>
                `portal-nav-link ${isActive ? 'active' : ''}`.trim()
              }
              onClick={() => setMenuOpen(false)}
            >
              {item.label}
            </NavLink>
          ))}
        </nav>

        <div className="portal-sidebar-footer">
          <Link to="/" className="portal-nav-link">
            Customer Storefront
          </Link>
          <Link to="/login" className="portal-nav-link">
            Switch Account
          </Link>
        </div>
      </aside>

      <div className="portal-main">
        <header className="portal-topbar">
          <div className="row-wrap">
            <button
              type="button"
              className="portal-menu-btn"
              onClick={() => setMenuOpen((prev) => !prev)}
              aria-label="Toggle navigation menu"
            >
              Menu
            </button>
            <span className="text-muted">{portalName}</span>
          </div>
          <div className="row-wrap">{topbarRight}</div>
        </header>

        <main className="portal-content">
          <Outlet />
        </main>
      </div>
    </div>
  );
}

export default DashboardShell;
