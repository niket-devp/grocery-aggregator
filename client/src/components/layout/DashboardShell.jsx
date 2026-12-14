import { useState } from 'react';
import { Outlet } from 'react-router-dom';
import Header from './Header';
import Sidebar from './Sidebar';
import ThemeToggle from '../common/ThemeToggle';
import { MenuIcon } from '../common/Icons';
import './DashboardShell.css';

const PORTAL_FOOTER_LINKS = [
  { label: 'Customer Storefront', to: '/' },
  { label: 'Switch Account', to: '/login' },
];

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
      <Sidebar
        title={portalName}
        roleLabel={roleLabel}
        badgeVariant={badgeVariant}
        links={links}
        footerLinks={PORTAL_FOOTER_LINKS}
        isOpen={menuOpen}
        onClose={() => setMenuOpen(false)}
      />

      <div className="portal-main">
        <Header
          leftSlot={
            <>
              <button
                type="button"
                className="portal-menu-btn"
                onClick={() => setMenuOpen((prev) => !prev)}
                aria-label="Toggle navigation menu"
                aria-expanded={menuOpen}
              >
                <MenuIcon size={16} />
                <span>Menu</span>
              </button>
              <div className="portal-topbar-title">
                <span className="portal-topbar-accent" aria-hidden="true" />
                <span>{portalName}</span>
              </div>
            </>
          }
          rightSlot={
            <>
              <ThemeToggle />
              {topbarRight}
            </>
          }
        />

        <main className="portal-content">
          <Outlet />
        </main>
      </div>
    </div>
  );
}

export default DashboardShell;
