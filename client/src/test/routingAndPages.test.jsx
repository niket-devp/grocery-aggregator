import { describe, expect, it, vi } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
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

  it('does not display products or fire backend query before a pincode is entered', () => {
    const fetchSpy = vi.spyOn(globalThis, 'fetch');
    renderRoute('/');

    expect(screen.getByText('Enter your pincode to view products')).toBeInTheDocument();
    expect(fetchSpy).not.toHaveBeenCalled();
    expect(screen.getByRole('button', { name: 'Search' })).toBeInTheDocument();
  });

  it('fires backend lowest-price query for given pincode and renders backend products directly', async () => {
    const user = userEvent.setup();
    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockResolvedValue({
      ok: true,
      headers: { get: () => 'application/json' },
      json: async () => ({
        products: [
          {
            id: 'srv-1',
            name: 'Pincode Milk',
            unit: '1 L',
            price: 58,
            stock: 10,
            shopName: 'Nearby Store 411001',
          },
        ],
        totalPages: 1,
        totalItems: 1,
      }),
    });

    renderRoute('/');

    await user.type(screen.getByLabelText('Delivery Pincode'), '123');
    await user.click(screen.getByRole('button', { name: 'Check Pincode' }));
    expect(screen.getByRole('alert')).toHaveTextContent('Enter a valid 6-digit pincode');
    expect(fetchSpy).not.toHaveBeenCalled();

    await user.clear(screen.getByLabelText('Delivery Pincode'));
    await user.type(screen.getByLabelText('Delivery Pincode'), '411001');
    await user.click(screen.getByRole('button', { name: 'Check Pincode' }));

    await waitFor(() => {
      expect(fetchSpy).toHaveBeenCalled();
    });

    const calledUrl = fetchSpy.mock.calls[0][0];
    expect(calledUrl).toContain('/api/customer/products');
    expect(calledUrl).toContain('pincode=411001');
    expect(calledUrl).toContain('sort=lowest_price');

    expect(await screen.findByText('Pincode Milk')).toBeInTheDocument();
  });

  it('supports search with single clear button, category dropdown, and pincode query on ProductsPage', async () => {
    const user = userEvent.setup();
    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockResolvedValue({
      ok: true,
      headers: { get: () => 'application/json' },
      json: async () => ({ products: [], totalPages: 1, totalItems: 0 }),
    });

    renderRoute('/products');
    expect(screen.getByText('Enter your pincode first')).toBeInTheDocument();

    await user.type(screen.getByLabelText('Delivery Pincode'), '411001');
    await user.click(screen.getByRole('button', { name: 'Check Pincode' }));

    const searchInput = screen.getByLabelText('Search Products');
    await user.type(searchInput, 'Milk');
    expect(searchInput).toHaveValue('Milk');
    expect(screen.getAllByRole('button', { name: 'Clear search' })).toHaveLength(1);
    await user.click(screen.getByRole('button', { name: 'Search' }));

    const categorySelect = screen.getByLabelText('Category');
    await user.selectOptions(categorySelect, 'dairy');
    expect(categorySelect).toHaveValue('dairy');

    await waitFor(() => {
      const lastUrl = fetchSpy.mock.calls.at(-1)[0];
      expect(lastUrl).toContain('pincode=411001');
      expect(lastUrl).toContain('q=Milk');
      expect(lastUrl).toContain('category=dairy');
      expect(lastUrl).toContain('sort=lowest_price');
    });
  });

  it('shows UI preview entries for sample pincodes when backend is offline and empty for unknown pincodes', async () => {
    const user = userEvent.setup();
    vi.spyOn(globalThis, 'fetch').mockRejectedValue(new Error('Network offline'));

    renderRoute('/');

    await user.type(screen.getByLabelText('Delivery Pincode'), '411001');
    await user.click(screen.getByRole('button', { name: 'Check Pincode' }));

    expect(await screen.findByText('UI Preview Entries for Pincode 411001')).toBeInTheDocument();
    expect(screen.getByText('Organic Farm Milk')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Change Pincode' }));
    const input = screen.getByLabelText('Delivery Pincode');
    await user.clear(input);
    await user.type(input, '999999');
    await user.click(screen.getByRole('button', { name: 'Check Pincode' }));

    expect(await screen.findByText('No products available in 999999')).toBeInTheDocument();
  });

  it('renders Customer OrdersPage entries and opens Rate Product modal', async () => {
    const user = userEvent.setup();
    renderRoute('/orders');

    expect(screen.getByText('ORD-1042')).toBeInTheDocument();
    expect(screen.getByText('ORD-1035')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Rate Product' }));
    expect(screen.getByRole('dialog')).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Rate Order ORD-1035' })).toBeInTheDocument();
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

  it('renders populated validation entries in Admin tables', () => {
    const first = renderRoute('/admin/products');
    expect(screen.getByText('Organic Farm Milk')).toBeInTheDocument();
    first.unmount();

    const second = renderRoute('/admin/orders');
    expect(screen.getByText('ORD-1041')).toBeInTheDocument();
    second.unmount();

    renderRoute('/admin/reports');
    expect(screen.getByText('Green Valley Mart')).toBeInTheDocument();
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

  it('renders populated validation entries in Shopkeeper tables', () => {
    const first = renderRoute('/shopkeeper/catalog');
    expect(screen.getByText('Organic Farm Milk')).toBeInTheDocument();
    first.unmount();

    const second = renderRoute('/shopkeeper/inventory');
    expect(screen.getByText('Basmati Rice Premium')).toBeInTheDocument();
    second.unmount();

    renderRoute('/shopkeeper/reports');
    expect(screen.getByText('2026-12-11')).toBeInTheDocument();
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

  it('renders populated validation entries on CompletedEarningsPage', () => {
    renderRoute('/delivery/earnings');
    expect(screen.getByText('ORD-1035')).toBeInTheDocument();
    expect(screen.getByText('FreshBasket Hub → Baner')).toBeInTheDocument();
  });
});

describe('Fallback Route', () => {
  it('renders NotFoundPage for unknown URLs', () => {
    renderRoute('/unknown/route');
    expect(screen.getByRole('heading', { name: 'Page Not Found' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Back to Home' })).toHaveAttribute('href', '/');
  });
});
