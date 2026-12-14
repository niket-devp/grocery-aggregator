import { Link, NavLink } from 'react-router-dom';
import StatusBadge from '../common/StatusBadge';
import { getNavIconForRoute } from '../common/Icons';
import './Sidebar.css';

function Sidebar({
  title,
  roleLabel,
  badgeVariant = 'info',
  links = [],
  footerLinks = [],
  isOpen = false,
  onClose,
}) {
  return (
    <>
      <div
        className={`app-sidebar-backdrop ${isOpen ? 'open' : ''}`}
        onClick={onClose}
      />

      <aside className={`app-sidebar ${isOpen ? 'open' : ''}`}>
        <div className="app-sidebar-brand">
          <div className="app-sidebar-brand-left">
            <span className="app-sidebar-dot" aria-hidden="true" />
            <span className="app-sidebar-title">{title}</span>
          </div>
          {roleLabel && <StatusBadge variant={badgeVariant}>{roleLabel}</StatusBadge>}
        </div>

        <nav className="app-sidebar-nav" aria-label={`${roleLabel || title} navigation`}>
          {links.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.to.split('/').length <= 2}
              className={({ isActive }) =>
                `app-sidebar-link ${isActive ? 'active' : ''}`.trim()
              }
              onClick={onClose}
            >
              <span className="app-sidebar-icon" aria-hidden="true">
                {getNavIconForRoute(item.to)}
              </span>
              <span>{item.label}</span>
            </NavLink>
          ))}
        </nav>

        {footerLinks.length > 0 && (
          <div className="app-sidebar-footer">
            {footerLinks.map((item) => (
              <Link key={item.to} to={item.to} className="app-sidebar-link" onClick={onClose}>
                <span className="app-sidebar-icon" aria-hidden="true">
                  {getNavIconForRoute(item.to)}
                </span>
                <span>{item.label}</span>
              </Link>
            ))}
          </div>
        )}
      </aside>
    </>
  );
}

export default Sidebar;
