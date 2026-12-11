import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import AppRouter from '../routes/AppRouter';

function renderRoute(path) {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <AppRouter />
    </MemoryRouter>
  );
}

describe('Customer Routes & Screens', () => {
  it.each([
    ['/', 'Fresh Groceries Delivered Fast'],
    ['/products', 'Grocery Catalog'],
    ['/cart', 'Your Cart'],
    ['/orders', 'My Orders'],
  ])('renders %s with heading "%s"', (path, heading) => {
    renderRoute(path);
    expect(screen.getByRole('heading', { name: heading })).toBeInTheDocument();
  });

  it('supports search and filter inputs on ProductsPage and disabled checkout on empty CartPage', async () => {
    const user = userEvent.setup();
    renderRoute('/products');

    const searchInput = screen.getByLabelText('Search Products');
    await user.type(searchInput, 'Milk');
    expect(searchInput).toHaveValue('Milk');

    const categorySelect = screen.getByLabelText('Category');
    await user.selectOptions(categorySelect, 'dairy');
    expect(categorySelect).toHaveValue('dairy');
  });

  it('keeps Place Order disabled when cart is empty', () => {
    renderRoute('/cart');
    expect(screen.getByRole('button', { name: 'Place Order' })).toBeDisabled();
    expect(screen.getByRole('link', { name: 'Browse Groceries' })).toHaveAttribute('href', '/products');
  });
});

describe('Auth Routes & Role Preview Navigation', () => {
  it.each([
    ['customer', 'Fresh Groceries Delivered Fast'],
    ['shopkeeper', 'Shopkeeper Dashboard'],
    ['delivery', 'Delivery Overview'],
    ['admin', 'Admin Dashboard'],
  ])('navigates from LoginPage to %s portal on submit', async (roleValue, expectedHeading) => {
    const user = userEvent.setup();
    renderRoute('/login');

    await user.type(screen.getByLabelText('Email'), 'user@freshcart.in');
    await user.type(screen.getByLabelText('Password'), 'password123');
    await user.selectOptions(screen.getByLabelText('Portal Role (Preview)'), roleValue);
    await user.click(screen.getByRole('button', { name: 'Continue to Portal' }));

    expect(screen.getByRole('heading', { name: expectedHeading })).toBeInTheDocument();
  });

  it('submits RegisterPage and navigates to LoginPage', async () => {
    const user = userEvent.setup();
    renderRoute('/register');

    await user.type(screen.getByLabelText('Full Name'), 'Priya Nair');
    await user.type(screen.getByLabelText('Email'), 'priya@example.com');
    await user.type(screen.getByLabelText('Phone Number'), '9876543210');
    await user.type(screen.getByLabelText('Password'), 'secret1234');
    await user.click(screen.getByRole('button', { name: 'Create Account' }));

    expect(screen.getByRole('heading', { name: 'Sign In' })).toBeInTheDocument();
  });
});

describe('Admin Routes & Screens', () => {
  it.each([
    ['/admin', 'Admin Dashboard'],
    ['/admin/shopkeepers', 'Shopkeeper Management'],
    ['/admin/products', 'Master Product Catalog'],
    ['/admin/stock', 'Shop-Wise Stock Monitor'],
    ['/admin/orders', 'Orders & Dispatch'],
    ['/admin/margins', 'Margin Configuration'],
    ['/admin/reports', 'Shopkeeper Sales Reports'],
  ])('renders %s with heading "%s"', (path, heading) => {
    renderRoute(path);
    expect(screen.getByRole('heading', { name: heading })).toBeInTheDocument();
  });

  it('renders editable default margin inputs on MarginsPage', () => {
    renderRoute('/admin/margins');
    expect(screen.getByLabelText('Platform Margin (%)')).toHaveValue(10);
    expect(screen.getByLabelText('Shopkeeper Share (%)')).toHaveValue(80);
    expect(screen.getByLabelText('Delivery Partner Share (%)')).toHaveValue(10);
  });
});

describe('Shopkeeper Routes & Screens', () => {
  it.each([
    ['/shopkeeper', 'Shopkeeper Dashboard'],
    ['/shopkeeper/onboarding', 'Shop Registration & Documents'],
    ['/shopkeeper/catalog', 'Common Product Catalog'],
    ['/shopkeeper/inventory', 'Inventory & Pricing'],
    ['/shopkeeper/orders', 'Shop Orders'],
    ['/shopkeeper/reports', 'Sales & Order Reports'],
  ])('renders %s with heading "%s"', (path, heading) => {
    renderRoute(path);
    expect(screen.getByRole('heading', { name: heading })).toBeInTheDocument();
  });

  it('includes KYC document upload field on ShopRegistrationPage', () => {
    renderRoute('/shopkeeper/onboarding');
    const fileInput = screen.getByLabelText('Business Document (PDF/Image)');
    expect(fileInput).toHaveAttribute('type', 'file');
  });
});

describe('Delivery Partner Routes & Screens', () => {
  it.each([
    ['/delivery', 'Delivery Overview'],
    ['/delivery/orders', 'Assigned Orders'],
    ['/delivery/earnings', 'Completed Orders & Earnings'],
    ['/delivery/profile', 'Delivery Partner Profile'],
  ])('renders %s with heading "%s"', (path, heading) => {
    renderRoute(path);
    expect(screen.getByRole('heading', { name: heading })).toBeInTheDocument();
  });

  it('allows changing availability on DeliveryProfilePage', async () => {
    const user = userEvent.setup();
    renderRoute('/delivery/profile');

    const availability = screen.getByLabelText('Availability');
    expect(availability).toHaveValue('available');
    await user.selectOptions(availability, 'offline');
    expect(availability).toHaveValue('offline');
  });
});

describe('Fallback Route', () => {
  it('renders NotFoundPage for unknown URLs', () => {
    renderRoute('/unknown/route');
    expect(screen.getByRole('heading', { name: 'Page Not Found' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Back to Home' })).toHaveAttribute('href', '/');
  });
});
