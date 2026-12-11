import { Link, NavLink } from 'react-router-dom';
import StatusBadge from '../common/StatusBadge';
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
          <span className="app-sidebar-title">{title}</span>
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
              {item.label}
            </NavLink>
          ))}
        </nav>

        {footerLinks.length > 0 && (
          <div className="app-sidebar-footer">
            {footerLinks.map((item) => (
              <Link key={item.to} to={item.to} className="app-sidebar-link" onClick={onClose}>
                {item.label}
              </Link>
            ))}
          </div>
        )}
      </aside>
    </>
  );
}

export default Sidebar;
