import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import Header from '../components/layout/Header';
import Sidebar from '../components/layout/Sidebar';
import Footer from '../components/layout/Footer';
import DashboardShell from '../components/layout/DashboardShell';
import CustomerLayout from '../layouts/CustomerLayout';
import AdminLayout from '../layouts/AdminLayout';
import ShopkeeperLayout from '../layouts/ShopkeeperLayout';
import DeliveryLayout from '../layouts/DeliveryLayout';
import { ROLES, ROLE_LINKS } from '../constants/roles';

function renderWithLayout(initialPath, LayoutComponent) {
  return render(
    <MemoryRouter initialEntries={[initialPath]}>
      <Routes>
        <Route path="/*" element={<LayoutComponent />}>
          <Route path="*" element={<div>Outlet Content</div>} />
        </Route>
      </Routes>
    </MemoryRouter>
  );
}

describe('Shared Layout Components (Header, Sidebar, Footer)', () => {
  it('renders Header with left, center, and right slots', () => {
    render(
      <Header
        contained
        leftSlot={<span>Brand</span>}
        centerSlot={<nav aria-label="Center">Links</nav>}
        rightSlot={<button type="button">Action</button>}
      />
    );

    expect(screen.getByText('Brand')).toBeInTheDocument();
    expect(screen.getByRole('navigation', { name: 'Center' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Action' })).toBeInTheDocument();
  });

  it('renders Sidebar links, footer links, and triggers onClose on backdrop click', async () => {
    const user = userEvent.setup();
    const onClose = vi.fn();

    const { container } = render(
      <MemoryRouter initialEntries={['/admin']}>
        <Sidebar
          title="Portal"
          roleLabel="Admin"
          links={[{ label: 'Dashboard', to: '/admin' }]}
          footerLinks={[{ label: 'Storefront', to: '/' }]}
          isOpen
          onClose={onClose}
        />
      </MemoryRouter>
    );

    expect(screen.getByText('Portal')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Dashboard' })).toHaveAttribute('href', '/admin');
    expect(screen.getByRole('link', { name: 'Storefront' })).toHaveAttribute('href', '/');

    await user.click(container.querySelector('.app-sidebar-backdrop'));
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('renders Footer with brand text and navigation links', () => {
    render(
      <MemoryRouter>
        <Footer
          brandText="FreshCart Footer"
          links={[{ label: 'Admin', to: '/admin' }]}
        />
      </MemoryRouter>
    );

    expect(screen.getByText('FreshCart Footer')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Admin' })).toHaveAttribute('href', '/admin');
  });
});

describe('Role Layouts & Responsive Shell', () => {
  it('renders CustomerLayout with storefront navigation, auth actions, and footer links', () => {
    renderWithLayout('/', CustomerLayout);

    expect(screen.getByText('FreshCart')).toBeInTheDocument();
    expect(screen.getByText('10-min Delivery')).toBeInTheDocument();

    ROLE_LINKS[ROLES.CUSTOMER].forEach((link) => {
      expect(screen.getByRole('link', { name: link.label })).toHaveAttribute('href', link.to);
    });
    expect(screen.queryByRole('link', { name: 'Categories' })).not.toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'Products' })).not.toBeInTheDocument();

    expect(screen.getByRole('button', { name: /Switch to (dark|light) theme/ })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Login' })).toHaveAttribute('href', '/login');
    expect(screen.getByRole('link', { name: 'Register' })).toHaveAttribute('href', '/register');
    expect(screen.getByRole('link', { name: 'Register Your Shop' })).toHaveAttribute('href', '/register-shop');
    expect(screen.getByRole('link', { name: 'Register as Delivery Partner' })).toHaveAttribute('href', '/delivery/register');
    expect(screen.queryByRole('link', { name: 'Shopkeeper Portal' })).not.toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'Delivery Portal' })).not.toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'Admin Portal' })).not.toBeInTheDocument();
    expect(screen.getByText('Outlet Content')).toBeInTheDocument();
  });

  it('renders AdminLayout with all admin links and low-stock alert badge', () => {
    renderWithLayout('/admin', AdminLayout);

    expect(screen.getAllByText('FreshCart Admin').length).toBeGreaterThanOrEqual(1);
    expect(screen.getByRole('button', { name: /Switch to (dark|light) theme/ })).toBeInTheDocument();
    expect(screen.getByText('Admin')).toBeInTheDocument();
    expect(screen.getByText('Low-Stock Alerts: 0')).toBeInTheDocument();

    ROLE_LINKS[ROLES.ADMIN].forEach((link) => {
      expect(screen.getByRole('link', { name: link.label })).toHaveAttribute('href', link.to);
    });
    expect(screen.queryByRole('link', { name: 'Order Reassignment' })).not.toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'Delivery Assignment' })).not.toBeInTheDocument();
  });

  it('renders ShopkeeperLayout with all shopkeeper links and store status badge', () => {
    renderWithLayout('/shopkeeper', ShopkeeperLayout);

    expect(screen.getAllByText('Shopkeeper Hub').length).toBeGreaterThanOrEqual(1);
    expect(screen.getByText('Shopkeeper')).toBeInTheDocument();
    expect(screen.getByText('Alerts: 0')).toBeInTheDocument();
    expect(screen.getByText('Store Status: Active')).toBeInTheDocument();

    ROLE_LINKS[ROLES.SHOPKEEPER].forEach((link) => {
      expect(screen.getByRole('link', { name: link.label })).toHaveAttribute('href', link.to);
    });
  });

  it('renders DeliveryLayout with all delivery links and availability badge', () => {
    renderWithLayout('/delivery', DeliveryLayout);

    expect(screen.getAllByText('Delivery Partner').length).toBeGreaterThanOrEqual(1);
    expect(screen.getByText('Delivery')).toBeInTheDocument();
    expect(screen.getByText('Status: Available')).toBeInTheDocument();

    ROLE_LINKS[ROLES.DELIVERY].forEach((link) => {
      expect(screen.getByRole('link', { name: link.label })).toHaveAttribute('href', link.to);
    });
  });

  it('toggles mobile navigation drawer open and closed in DashboardShell', async () => {
    const user = userEvent.setup();

    const { container } = render(
      <MemoryRouter initialEntries={['/admin']}>
        <Routes>
          <Route
            path="/admin"
            element={
              <DashboardShell
                portalName="Test Portal"
                roleLabel="Tester"
                links={[{ label: 'Home', to: '/admin' }]}
              />
            }
          >
            <Route index element={<div>Portal Body</div>} />
          </Route>
        </Routes>
      </MemoryRouter>
    );

    const sidebar = container.querySelector('.app-sidebar');
    const backdrop = container.querySelector('.app-sidebar-backdrop');
    const menuBtn = screen.getByRole('button', { name: 'Toggle navigation menu' });

    expect(sidebar).not.toHaveClass('open');
    await user.click(menuBtn);
    expect(sidebar).toHaveClass('open');
    expect(backdrop).toHaveClass('open');

    await user.click(backdrop);
    expect(sidebar).not.toHaveClass('open');
  });
});
