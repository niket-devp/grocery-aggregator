'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import StatusBadge from '../common/StatusBadge';
import { getNavIconForRoute } from '../common/Icons';
import './Sidebar.css';

function isSidebarLinkActive(pathname, to, end) {
  if (!pathname) return false;
  if (end) return pathname === to;
  return pathname === to || pathname.startsWith(`${to}/`);
}

function Sidebar({
  title,
  roleLabel,
  badgeVariant = 'info',
  links = [],
  footerLinks = [],
  isOpen = false,
  onClose,
}) {
  const pathname = usePathname() || '/';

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
          {links.map((item) => {
            const active = isSidebarLinkActive(pathname, item.to, item.to.split('/').length <= 2);
            return (
              <Link
                key={item.to}
                href={item.to}
                className={`app-sidebar-link ${active ? 'active' : ''}`.trim()}
                onClick={onClose}
              >
                <span className="app-sidebar-icon" aria-hidden="true">
                  {getNavIconForRoute(item.to)}
                </span>
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>

        {footerLinks.length > 0 && (
          <div className="app-sidebar-footer">
            {footerLinks.map((item) => (
              <Link key={item.to} href={item.to} className="app-sidebar-link" onClick={onClose}>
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
