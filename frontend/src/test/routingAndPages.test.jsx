import { describe, expect, it, vi } from 'vitest';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { NextMemoryRouter } from './NextMemoryRouter';
import TestAppRouter from './TestAppRouter';

function renderRoute(path) {
  return render(
    <NextMemoryRouter initialEntries={[path]}>
      <TestAppRouter />
    </NextMemoryRouter>
  );
}

function mockStorefrontProductsFetch(products = []) {
  return vi.spyOn(globalThis, 'fetch').mockImplementation(async (url) => {
    const u = String(url);
    if (u.includes('/api/customer/products/')) {
      const id = u.split('/api/customer/products/')[1];
      const found = products.find((p) => p.id === id) || null;
      if (!found) {
        return { ok: false, status: 404, headers: { get: () => 'application/json' }, json: async () => ({}) };
      }
      return {
        ok: true,
        status: 200,
        headers: { get: () => 'application/json' },
        json: async () => ({ success: true, data: { product: found, ratings: [] } }),
      };
    }
    if (u.includes('/api/customer/products')) {
      return {
        ok: true,
        status: 200,
        headers: { get: () => 'application/json' },
        json: async () => ({
          success: true,
          data: { products },
          meta: { totalPages: 1, totalItems: products.length },
        }),
      };
    }
    throw new Error('Offline');
  });
}

function seedCustomerSession(overrides = {}) {
  window.sessionStorage.setItem(
    'freshcart-customer-auth',
    JSON.stringify({
      isAuthenticated: true,
      customer: {
        id: 'cust-1',
        name: 'Aarav Sharma',
        username: 'aarav_s',
        email: 'aarav@freshcart.in',
        phone: '9876543210',
        address: '101 Baner Road, Pune',
        photoUrl: '',
        notificationsEnabled: true,
        defaultPincode: '411001',
        addresses: [
          {
            id: 'addr-1',
            label: 'Home',
            fullName: 'Aarav Sharma',
            phone: '9876543210',
            street: 'Flat 204, Baner Crest',
            city: 'Pune',
            state: 'Maharashtra',
            pincode: '411001',
            isDefault: true,
          },
          {
            id: 'addr-2',
            label: 'Office',
            fullName: 'Aarav Sharma',
            phone: '9876543210',
            street: 'Tower B, MG Road Tech Park',
            city: 'Pune',
            state: 'Maharashtra',
            pincode: '411001',
            isDefault: false,
          },
        ],
        ...overrides,
      },
    })
  );
}

function authenticateAdmin() {
  window.sessionStorage.setItem('freshcart-admin-auth', 'true');
}

function approveShopkeeper() {
  window.sessionStorage.setItem(
    'freshcart-shop-access',
    JSON.stringify({
      submittedRequestId: 'req-approved',
      loggedInShopEmail: 'approved@shop.in',
      shopRequests: [
        {
          id: 'req-approved',
          owner: 'Approved Owner',
          name: 'Green Valley Mart',
          email: 'approved@shop.in',
          username: 'shop_approved',
          phone: '9876543210',
          address: '12 FC Road',
          status: 'active',
        },
      ],
    })
  );
}

function authenticateDelivery() {
  window.sessionStorage.setItem(
    'freshcart-delivery-state',
    JSON.stringify({
      loggedInPartnerEmail: 'rohan.verma@freshcart.in',
      partnerProfile: {
        id: 'dp-1',
        name: 'Rohan Verma',
        username: 'rider_rohan',
        email: 'rohan.verma@freshcart.in',
        phone: '9876500000',
        address: 'Sector 4, Pune',
        city: 'Pune',
        vehicleType: 'EV Scooter',
        vehicleNumber: 'MH12AB1234',
        licenseNumber: 'DL123456',
        availability: 'available',
        verificationStatus: 'approved',
        notificationsEnabled: true,
      },
      partnerRequests: [
        {
          id: 'dp-1',
          name: 'Rohan Verma',
          username: 'rider_rohan',
          email: 'rohan.verma@freshcart.in',
          phone: '9876500000',
          status: 'active',
        },
      ],
    })
  );
}

describe('Customer Routes & Screens', () => {
  it.each([
    ['/', 'Fresh Groceries Delivered Fast'],
    ['/products', 'Fresh Groceries Delivered Fast'],
    ['/cart', 'Your Cart'],
    ['/checkout', 'Checkout'],
    ['/orders', 'My Orders'],
    ['/profile', 'Customer Profile'],
    ['/ratings', 'Product Ratings'],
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
    const fetchSpy = mockStorefrontProductsFetch([
      {
        id: 'srv-1',
        name: 'Pincode Milk',
        unit: '1 L',
        price: 58,
        mrp: 65,
        stock: 10,
        shopName: 'Nearby Store 411001',
      },
    ]);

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

  it('supports search with single clear button, category dropdown, and empty state on ProductsPage', async () => {
    const user = userEvent.setup();
    mockStorefrontProductsFetch([]);

    renderRoute('/products');

    await user.type(screen.getByLabelText('Delivery Pincode'), '999999');
    await user.click(screen.getByRole('button', { name: 'Check Pincode' }));
    expect(await screen.findByText('No products available in 999999')).toBeInTheDocument();

    const searchInput = screen.getByRole('searchbox', { name: 'Search Products' });
    await user.type(searchInput, 'Milk');
    expect(screen.getAllByRole('button', { name: 'Clear search' })).toHaveLength(1);

    await user.selectOptions(screen.getByLabelText('Category'), 'dairy');
    expect(screen.getByLabelText('Category')).toHaveValue('dairy');
  });

  it('shows error alert cleanly when products backend fails instead of fake preview data', async () => {
    const user = userEvent.setup();
    vi.spyOn(globalThis, 'fetch').mockRejectedValue(new Error('Network down'));

    renderRoute('/');
    await user.type(screen.getByLabelText('Delivery Pincode'), '411001');
    await user.click(screen.getByRole('button', { name: 'Check Pincode' }));

    expect(await screen.findByText('Unable to Load Products')).toBeInTheDocument();
    expect(screen.queryByText('UI Preview Entries for Pincode 411001')).not.toBeInTheDocument();
  });

  it('detects pincode, city, state, and country via browser geolocation and Nominatim reverse API', async () => {
    const user = userEvent.setup();
    const getCurrentPosition = vi.fn((success) =>
      success({ coords: { latitude: 18.5204, longitude: 73.8567 } })
    );
    Object.defineProperty(navigator, 'geolocation', {
      value: { getCurrentPosition },
      configurable: true,
    });

    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockImplementation(async (url) => {
      const u = String(url);
      if (u.includes('nominatim.openstreetmap.org/reverse')) {
        return {
          ok: true,
          headers: { get: () => 'application/json' },
          json: async () => ({
            address: {
              postcode: '411001',
              city: 'Pune',
              state: 'Maharashtra',
              country: 'India',
            },
          }),
        };
      }
      if (u.includes('/api/customer/products')) {
        return {
          ok: true,
          status: 200,
          headers: { get: () => 'application/json' },
          json: async () => ({
            success: true,
            data: {
              products: [
                {
                  id: 'prod-1',
                  name: 'Organic Farm Milk',
                  unit: '1 L',
                  price: 64,
                  mrp: 72,
                  stock: 12,
                  shopName: 'Store A',
                },
              ],
            },
            meta: { totalPages: 1, totalItems: 1 },
          }),
        };
      }
      throw new Error('Offline');
    });

    renderRoute('/');
    await user.click(screen.getByRole('button', { name: 'Use Current Location' }));

    expect(await screen.findByText(/Pune, Maharashtra, India/)).toBeInTheDocument();
    expect(await screen.findByText('Organic Farm Milk')).toBeInTheDocument();

    const nominatimCall = fetchSpy.mock.calls.find(([u]) =>
      String(u).includes('nominatim.openstreetmap.org/reverse')
    );
    expect(nominatimCall[0]).toContain('lat=18.5204');
    expect(nominatimCall[0]).toContain('lon=73.8567');
  });

  it('shows accessible error if browser geolocation permission is denied', async () => {
    const user = userEvent.setup();
    Object.defineProperty(navigator, 'geolocation', {
      value: {
        getCurrentPosition: (_success, errorCb) => errorCb({ code: 1 }),
      },
      configurable: true,
    });

    renderRoute('/');
    await user.click(screen.getByRole('button', { name: 'Use Current Location' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Location permission denied');
  });

  it('supports adding, updating quantities, placing an order, tracking, and return/replace workflow', async () => {
    const user = userEvent.setup();
    seedCustomerSession();
    mockStorefrontProductsFetch([
      {
        id: 'prod-spinach',
        name: 'Organic Baby Spinach',
        unit: '250 g',
        price: 35,
        mrp: 45,
        stock: 8,
        shopName: 'FreshBasket Hub',
      },
    ]);

    renderRoute('/');
    await user.type(screen.getByLabelText('Delivery Pincode'), '411001');
    await user.click(screen.getByRole('button', { name: 'Check Pincode' }));

    expect(await screen.findByText('Organic Baby Spinach')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Add' }));
    await user.click(screen.getByRole('button', { name: 'Cart (1)' }));

    expect(screen.getByRole('heading', { name: 'Your Cart' })).toBeInTheDocument();
    expect(screen.getByText('₹35.00')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Increase Organic Baby Spinach' }));
    expect(screen.getByText('₹70.00')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Proceed to Checkout' }));
    expect(screen.getByRole('heading', { name: 'Checkout' })).toBeInTheDocument();

    const savedAddressSelect = screen.getByLabelText(/Select Saved Address/);
    await user.selectOptions(savedAddressSelect, 'addr-2');
    expect(screen.getByLabelText(/Street Address/)).toHaveValue('Tower B, MG Road Tech Park');

    await user.click(screen.getByRole('button', { name: 'Place Order' }));
    expect(await screen.findByRole('heading', { name: 'Order Confirmed!' })).toBeInTheDocument();

    // Navigate to Order Details to test status progression and Return/Replace
    await user.click(screen.getByRole('button', { name: 'Track Order' }));

    // Advance placed -> accepted -> packed -> picked_up -> out_for_delivery -> delivered
    for (let i = 0; i < 5; i += 1) {
      await user.click(screen.getByRole('button', { name: 'Simulate Next Status' }));
    }
    expect(screen.getAllByText('delivered').length).toBeGreaterThanOrEqual(1);

    await user.click(screen.getByRole('button', { name: 'Request Return' }));
    await user.click(screen.getByRole('button', { name: 'Submit Return Request' }));
    expect(screen.getByText('return requested')).toBeInTheDocument();
  });

  it('splits orders per shop and validates UPI/Card/Net Banking fields on CheckoutPage', async () => {
    const user = userEvent.setup();
    seedCustomerSession();
    mockStorefrontProductsFetch([
      {
        id: 'p-shop1',
        name: 'Spinach',
        unit: '250 g',
        price: 35,
        mrp: 45,
        stock: 8,
        shopName: 'FreshBasket Hub',
      },
      {
        id: 'p-shop2',
        name: 'Farm Milk',
        unit: '1 L',
        price: 64,
        mrp: 72,
        stock: 12,
        shopName: 'Green Valley Mart',
      },
    ]);

    renderRoute('/');
    await user.type(screen.getByLabelText('Delivery Pincode'), '411001');
    await user.click(screen.getByRole('button', { name: 'Check Pincode' }));

    expect(await screen.findByText('Spinach')).toBeInTheDocument();
    const addBtns = screen.getAllByRole('button', { name: 'Add' });
    await user.click(addBtns[0]);
    await user.click(addBtns[1]);

    await user.click(screen.getByRole('button', { name: 'Cart (2)' }));
    expect(screen.getByText('Items from 2 Different Shops')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Proceed to Checkout' }));
    expect(screen.getByText('Orders Split by Shop')).toBeInTheDocument();

    const paymentSelect = screen.getByLabelText('Payment Method');
    await user.selectOptions(paymentSelect, 'UPI');
    await user.click(screen.getByRole('button', { name: 'Place Order' }));
    expect(screen.getByRole('alert')).toHaveTextContent('Enter a valid UPI ID');

    await user.selectOptions(paymentSelect, 'Net Banking');
    await user.type(screen.getByLabelText(/Account Holder Name/), 'Aarav Sharma');
    await user.type(screen.getByLabelText(/Bank Account Number/), '123456789012');
    await user.type(screen.getByLabelText(/IFSC Code/), 'HDFC0001234');
    await user.click(screen.getByRole('button', { name: 'Place Order' }));

    expect(await screen.findByRole('heading', { name: 'Order Confirmed!' })).toBeInTheDocument();
  }, 15000);

  it('loads ProductDetailsPage via backend API and blocks unpurchased rating', async () => {
    mockStorefrontProductsFetch([
      {
        id: 'prod-3',
        name: 'Whole Wheat Bread',
        unit: '400 g',
        price: 48,
        mrp: 52,
        stock: 10,
        shopName: 'Store B',
      },
    ]);

    renderRoute('/products/prod-3');
    expect(await screen.findByRole('heading', { name: 'Whole Wheat Bread' })).toBeInTheDocument();
    expect(screen.getByText('Verified Purchase Required')).toBeInTheDocument();
  });

  it('keeps profile read-only until Edit profile is clicked and updates fields on ProfilePage', async () => {
    const user = userEvent.setup();
    seedCustomerSession();
    renderRoute('/profile');

    const nameInput = screen.getByLabelText(/^Name/);
    const photoInput = screen.getByLabelText('Photo');

    expect(nameInput).toBeDisabled();
    expect(photoInput).toBeDisabled();
    expect(screen.getByRole('link', { name: 'Contact us' })).toHaveAttribute(
      'href',
      'mailto:support@freshcart.in'
    );

    const notifSwitch = screen.getByRole('switch', { name: 'Notifications' });
    await user.click(notifSwitch);
    expect(notifSwitch).not.toBeChecked();

    await user.click(screen.getByRole('button', { name: 'Change password' }));
    expect(screen.getByRole('heading', { name: 'Change Password' })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Close modal' }));

    await user.click(screen.getByRole('button', { name: 'Edit profile' }));
    expect(nameInput).toBeEnabled();
    await user.clear(nameInput);
    await user.type(nameInput, 'Aarav M.');
    await user.click(screen.getByRole('button', { name: 'Save Profile' }));
    expect(screen.getByText('Profile details updated.')).toBeInTheDocument();
    expect(screen.getByLabelText(/^Name/)).toBeDisabled();
  });

  it('supports adding, setting default, editing, and removing saved addresses on ProfilePage', async () => {
    const user = userEvent.setup();
    seedCustomerSession({ addresses: [] });
    renderRoute('/profile');

    await user.click(screen.getByRole('button', { name: 'Add Address' }));
    expect(screen.getByRole('alert')).toBeInTheDocument();

    await user.type(screen.getByLabelText(/Address Label \(Home \/ Office\)/), 'Parents');
    await user.type(screen.getByLabelText(/Recipient Name/), 'Meera Sharma');
    await user.type(screen.getByLabelText(/Contact Number/), '9876501234');
    await user.type(screen.getByLabelText(/House \/ Street Address/), '45 FC Road');
    await user.type(screen.getByLabelText(/Landmark \(Optional\)/), 'Near Chowk');
    await user.type(screen.getByLabelText(/^City/), 'Pune');
    await user.type(screen.getByLabelText(/^State/), 'Maharashtra');
    await user.type(screen.getByLabelText(/^Pincode/), '411004');
    await user.click(screen.getByRole('button', { name: 'Add Address' }));

    expect(screen.getByText('Parents')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Edit' }));
    const editDialog = screen.getByRole('dialog');
    const editStreetInput = within(editDialog).getByLabelText(/House \/ Street Address/);
    await user.clear(editStreetInput);
    await user.type(editStreetInput, '99 JM Road');
    await user.click(within(editDialog).getByRole('button', { name: 'Save Address' }));
    expect(screen.getByText(/99 JM Road/)).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Remove' }));
    const confirmDialog = screen.getByRole('dialog');
    await user.click(within(confirmDialog).getByRole('button', { name: 'Remove' }));
    expect(screen.getByText(/No saved addresses/i)).toBeInTheDocument();
  });

  it('keeps Proceed to Checkout disabled when cart is empty', () => {
    renderRoute('/cart');
    expect(screen.getByRole('button', { name: 'Proceed to Checkout' })).toBeDisabled();
    expect(screen.getByRole('link', { name: 'Browse Groceries' })).toHaveAttribute('href', '/products');
  });

  it('shows Notify Me instead of +- controls on out-of-stock products and adds alert to Notification Center', async () => {
    const user = userEvent.setup();
    mockStorefrontProductsFetch([
      {
        id: 'prod-4',
        name: 'Cold Pressed Orange Juice',
        unit: '500 ml',
        price: 110,
        mrp: 120,
        stock: 0,
        shopName: 'City Fresh Store',
      },
    ]);

    const storefront = renderRoute('/');
    await user.type(screen.getByLabelText('Delivery Pincode'), '411001');
    await user.click(screen.getByRole('button', { name: 'Check Pincode' }));

    expect(await screen.findByText('Cold Pressed Orange Juice')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Notify Me' }));
    expect(screen.getByRole('button', { name: 'Notified' })).toBeDisabled();
    storefront.unmount();

    renderRoute('/notifications');
    expect(screen.getByText('Out of Stock Alert — Cold Pressed Orange Juice')).toBeInTheDocument();
  });
});

describe('Auth & Shop Registration Routes', () => {
  it('renders LoginPage with empty default fields, no role field, and signs in to Customer storefront', async () => {
    const user = userEvent.setup();
    renderRoute('/login');

    expect(screen.queryByLabelText(/Portal Role/)).not.toBeInTheDocument();
    expect(screen.getByLabelText(/Email/)).toHaveValue('');
    expect(screen.getByLabelText(/Password/)).toHaveValue('');

    await user.type(screen.getByLabelText('Email'), 'user@freshcart.in');
    await user.type(screen.getByLabelText('Password'), 'password123');
    await user.click(screen.getByRole('button', { name: 'Sign In' }));

    expect(screen.getByRole('heading', { name: 'Fresh Groceries Delivered Fast' })).toBeInTheDocument();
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

  it('requires user login on RegisterShopPage and starts with empty fields (no static test defaults)', async () => {
    const user = userEvent.setup();
    const guestView = renderRoute('/register-shop');
    expect(screen.getByRole('heading', { name: 'Login Required to Register Shop' })).toBeInTheDocument();
    guestView.unmount();

    const loginView = renderRoute('/login?redirect=/register-shop');
    await user.type(screen.getByLabelText('Email'), 'ramesh@mart.in');
    await user.type(screen.getByLabelText('Password'), 'password123');
    await user.click(screen.getByRole('button', { name: 'Sign In' }));

    expect(screen.getByRole('heading', { name: 'Register Your Shop' })).toBeInTheDocument();
    expect(screen.getByLabelText('Your Name')).toHaveValue('');
    expect(screen.getByLabelText('Shop Name')).toHaveValue('');

    await user.type(screen.getByLabelText('Your Name'), 'Ramesh Patel');
    await user.type(screen.getByLabelText('Shop Name'), 'Ramesh Mart');
    await user.type(screen.getByLabelText('Mobile Number'), '9876543210');
    await user.type(screen.getByLabelText('Email'), 'ramesh@mart.in');
    await user.type(screen.getByLabelText('GST Number'), '27ABCDE1234F1Z5');
    await user.type(screen.getByLabelText('FSSAI / Trade License Number'), '11524001000123');
    await user.type(screen.getByLabelText('Shop Address'), 'Shop 12, Baner Road');
    await user.type(screen.getByLabelText('City'), 'Pune');
    await user.type(screen.getByLabelText('Pincode'), '411001');
    await user.click(screen.getByRole('button', { name: 'Submit Details' }));

    expect(screen.getByText('Shop Registration Request Submitted')).toBeInTheDocument();
    expect(screen.getByText('Ramesh Mart')).toBeInTheDocument();
    loginView.unmount();
  });
});

describe('Admin Routes & Screens', () => {
  it.each(['/admin', '/admin/shopkeepers', '/admin/orders'])(
    'redirects %s to Admin Sign In when not logged in',
    (protectedPath) => {
      renderRoute(protectedPath);
      expect(screen.getByRole('heading', { name: 'Admin Sign In' })).toBeInTheDocument();
    }
  );

  it.each([
    ['/admin/login', 'Admin Sign In'],
    ['/admin', 'Admin Dashboard'],
    ['/admin/shopkeepers', 'Shopkeeper Management'],
    ['/admin/delivery-partners', 'Delivery Partner Management'],
    ['/admin/products', 'Master Product Catalog'],
    ['/admin/stock', 'Shop-Wise Stock Monitor'],
    ['/admin/notifications', 'Low-Stock Notifications'],
    ['/admin/orders', 'Orders Overview'],
    ['/admin/margins', 'Margin Configuration'],
    ['/admin/reports', 'Shopkeeper Sales Reports'],
    ['/admin/profile', 'Admin Profile'],
  ])('renders %s with heading "%s" when authenticated', (path, heading) => {
    authenticateAdmin();
    renderRoute(path);
    expect(screen.getByRole('heading', { name: heading })).toBeInTheDocument();
  });

  it('enforces Edit profile toggle before editing AdminProfilePage', async () => {
    authenticateAdmin();
    const user = userEvent.setup();
    renderRoute('/admin/profile');

    const nameInput = screen.getByLabelText(/^Name/);
    expect(nameInput).toBeDisabled();

    await user.click(screen.getByRole('button', { name: 'Edit profile' }));
    await user.type(nameInput, 'Vikram Admin');
    await user.type(screen.getByLabelText(/^Username/), 'vikram_admin');
    await user.type(screen.getByLabelText(/^Email/), 'admin@freshcart.in');
    await user.type(screen.getByLabelText(/^Contact\s*\*?$/), '9876543210');
    await user.type(screen.getByLabelText(/^Address\s*\*?$/), 'HQ Pune');
    await user.click(screen.getByRole('button', { name: 'Save Profile' }));

    expect(screen.getByText('Profile details updated.')).toBeInTheDocument();
    expect(screen.getByLabelText(/^Name/)).toBeDisabled();
  });

  it.each(['/admin/reassignment', '/admin/delivery-assignment'])(
    'does not expose removed manual assignment route %s',
    (removedPath) => {
      authenticateAdmin();
      renderRoute(removedPath);
      expect(screen.getByRole('heading', { name: 'Page Not Found' })).toBeInTheDocument();
    }
  );

  it('validates and signs in on AdminLoginPage with empty default fields', async () => {
    const user = userEvent.setup();
    renderRoute('/admin/login');

    expect(screen.getByLabelText(/Admin Email/)).toHaveValue('');
    expect(screen.getByLabelText(/Password/)).toHaveValue('');

    await user.click(screen.getByRole('button', { name: 'Sign In to Admin Panel' }));
    expect(screen.getAllByRole('alert').length).toBeGreaterThanOrEqual(2);

    await user.type(screen.getByLabelText(/Admin Email/), 'admin@freshcart.in');
    await user.type(screen.getByLabelText(/Password/), 'admin123');
    await user.click(screen.getByRole('button', { name: 'Sign In to Admin Panel' }));
    expect(screen.getByRole('heading', { name: 'Admin Dashboard' })).toBeInTheDocument();
  });

  it('supports adding, editing, and removing shopkeepers on ShopkeepersPage', async () => {
    authenticateAdmin();
    const user = userEvent.setup();
    renderRoute('/admin/shopkeepers');

    await user.click(screen.getByRole('button', { name: 'Add Shopkeeper' }));
    await user.type(screen.getByLabelText(/Shop Name/), 'Metro Grocery');
    await user.type(screen.getByLabelText(/Owner Name/), 'Neha Singh');
    await user.type(screen.getByLabelText(/Location/), 'Pune (411002)');
    await user.click(screen.getByRole('button', { name: 'Save Shopkeeper' }));
    expect(screen.getByText('Metro Grocery')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Edit' }));
    await user.clear(screen.getByLabelText(/Shop Name/));
    await user.type(screen.getByLabelText(/Shop Name/), 'Metro Supermart');
    await user.click(screen.getByRole('button', { name: 'Update Shopkeeper' }));
    expect(screen.getByText('Metro Supermart')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Remove' }));
    const dialog = screen.getByRole('dialog');
    await user.click(within(dialog).getByRole('button', { name: 'Remove' }));
    expect(screen.queryByText('Metro Supermart')).not.toBeInTheDocument();
  });

  it('manages master products, pincode rules, and filters on MasterProductsPage', async () => {
    authenticateAdmin();
    const user = userEvent.setup();
    renderRoute('/admin/products');

    await user.click(screen.getByRole('button', { name: 'Add Product' }));
    await user.type(screen.getByLabelText(/Product Name/), 'Fresh Curd');
    await user.type(screen.getByLabelText(/MRP \(₹\)/), '45');
    await user.clear(screen.getByLabelText(/Low-Stock Threshold/));
    await user.type(screen.getByLabelText(/Low-Stock Threshold/), '12');
    await user.click(screen.getByRole('button', { name: 'Save Product' }));
    expect(screen.getByText('Fresh Curd')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Pincodes' }));
    const pinInput = screen.getByLabelText('Enter 6-Digit Pincode');
    await user.type(pinInput, '400001');
    await user.click(screen.getByRole('button', { name: 'Restrict Pincode' }));
    await user.click(screen.getByRole('button', { name: 'Close modal' }));

    await user.selectOptions(screen.getByLabelText('Filter Products'), 'restricted');
    expect(screen.getByText('Fresh Curd')).toBeInTheDocument();
  });

  it('validates commission totals and calculates split amounts on MarginsPage', async () => {
    authenticateAdmin();
    const user = userEvent.setup();
    renderRoute('/admin/margins');

    expect(screen.getByLabelText('Platform Margin (%)')).toHaveValue(10);
    expect(screen.getByLabelText('Shopkeeper Share (%)')).toHaveValue(80);
    expect(screen.getByLabelText('Delivery Partner Share (%)')).toHaveValue(10);

    await user.clear(screen.getByLabelText('Platform Margin (%)'));
    await user.type(screen.getByLabelText('Platform Margin (%)'), '25');
    await user.click(screen.getByRole('button', { name: 'Save Margins' }));
    expect(screen.getByRole('alert')).toHaveTextContent('must be non-negative and total 100%');
  });

  it('renders Admin Orders and SalesReports without manual reassignment actions', () => {
    authenticateAdmin();
    const ordView = renderRoute('/admin/orders');
    expect(screen.queryByRole('button', { name: 'Reassign' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Assign Rider' })).not.toBeInTheDocument();
    ordView.unmount();

    renderRoute('/admin/reports');
    expect(screen.getAllByText('₹0').length).toBeGreaterThanOrEqual(1);
  });
});

describe('Shopkeeper Access Gate & Routes', () => {
  it('redirects /shopkeeper to /shopkeeper/login when not logged in, blocks email login, and shows Access Restricted for unapproved usernames', async () => {
    const user = userEvent.setup();
    const unauth = renderRoute('/shopkeeper');
    expect(screen.getByRole('heading', { name: 'Shopkeeper Sign In' })).toBeInTheDocument();
    unauth.unmount();

    renderRoute('/shopkeeper/login');
    await user.type(screen.getByLabelText(/Shopkeeper Username/), 'unknown@shop.in');
    await user.type(screen.getByLabelText(/Password/), 'secret123');
    await user.click(screen.getByRole('button', { name: 'Sign In to Shopkeeper Panel' }));
    expect(
      screen.getByText('Sign in with your assigned Shopkeeper username only (email is not allowed).')
    ).toBeInTheDocument();

    await user.clear(screen.getByLabelText(/Shopkeeper Username/));
    await user.type(screen.getByLabelText(/Shopkeeper Username/), 'unknown_shop');
    await user.click(screen.getByRole('button', { name: 'Sign In to Shopkeeper Panel' }));

    expect(screen.getByRole('heading', { name: 'Shopkeeper Access Restricted' })).toBeInTheDocument();
  });

  it('delivers username and password in Notifications after Admin approval, renders distinct layouts, and unlocks /shopkeeper ONLY with generated username', async () => {
    const user = userEvent.setup();

    const custLogin = renderRoute('/login?redirect=/register-shop');
    await user.type(screen.getByLabelText('Email'), 'kiran.owner@freshcart.in');
    await user.type(screen.getByLabelText('Password'), 'secret123');
    await user.click(screen.getByRole('button', { name: 'Sign In' }));

    await user.type(screen.getByLabelText('Your Name'), 'Kiran Owner');
    await user.type(screen.getByLabelText('Shop Name'), 'Kiran Mart');
    await user.type(screen.getByLabelText('Mobile Number'), '9876500001');
    await user.type(screen.getByLabelText('Email'), 'kiran@mart.in');
    await user.type(screen.getByLabelText('GST Number'), '27ABCDE1234F1Z5');
    await user.type(screen.getByLabelText('Shop Address'), 'MG Road');
    await user.type(screen.getByLabelText('City'), 'Pune');
    await user.type(screen.getByLabelText('Pincode'), '411001');
    await user.click(screen.getByRole('button', { name: 'Submit Details' }));
    custLogin.unmount();

    authenticateAdmin();
    const admin = renderRoute('/admin/shopkeepers');
    await user.click(screen.getByRole('button', { name: 'Approve' }));
    admin.unmount();

    const notifView = renderRoute('/notifications');
    expect(screen.getByText('Shop Approved — Kiran Mart')).toBeInTheDocument();
    expect(
      notifView.container.querySelector('[data-notification-layout="credentials"]')
    ).toBeInTheDocument();
    const usernameValue = screen.getByText(/^shop_kiranowner_/).textContent;
    const passwordValue = screen.getByText(/^Fresh@/).textContent;
    notifView.unmount();

    const loginView = renderRoute('/shopkeeper/login');
    // Email address must be blocked even for an approved shop
    await user.type(screen.getByLabelText(/Shopkeeper Username/), 'kiran@mart.in');
    await user.type(screen.getByLabelText(/Password/), passwordValue);
    await user.click(screen.getByRole('button', { name: 'Sign In to Shopkeeper Panel' }));
    expect(
      screen.getByText('Sign in with your assigned Shopkeeper username only (email is not allowed).')
    ).toBeInTheDocument();

    await user.clear(screen.getByLabelText(/Shopkeeper Username/));
    await user.type(screen.getByLabelText(/Shopkeeper Username/), usernameValue);
    await user.click(screen.getByRole('button', { name: 'Sign In to Shopkeeper Panel' }));
    expect(screen.getByRole('heading', { name: 'Shopkeeper Dashboard' })).toBeInTheDocument();
    loginView.unmount();
  });

  it.each([
    ['/shopkeeper', 'Shopkeeper Dashboard'],
    ['/shopkeeper/onboarding', 'Shop Registration & Documents'],
    ['/shopkeeper/profile', 'Shop Profile'],
    ['/shopkeeper/product-requests', 'Product Requests'],
    ['/shopkeeper/catalog', 'Common Product Catalog'],
    ['/shopkeeper/my-products', 'My Products'],
    ['/shopkeeper/pricing', 'Price & Discount Management'],
    ['/shopkeeper/inventory', 'Inventory & Pricing'],
    ['/shopkeeper/orders', 'Shop Orders'],
    ['/shopkeeper/packing', 'Order Packing'],
    ['/shopkeeper/notifications', 'Shopkeeper Notifications'],
    ['/shopkeeper/reports', 'Sales & Order Reports'],
  ])('renders %s with heading "%s" once approved by Admin', (path, heading) => {
    approveShopkeeper();
    renderRoute(path);
    expect(screen.getByRole('heading', { name: heading })).toBeInTheDocument();
  });

  it('submits product requests and enforces Edit profile toggle on ShopProfilePage', async () => {
    approveShopkeeper();
    const user = userEvent.setup();
    const reqView = renderRoute('/shopkeeper/product-requests');

    await user.type(screen.getByLabelText(/Product Name/), 'A2 Desi Ghee');
    await user.type(screen.getByLabelText(/Quantity/), '500');
    await user.selectOptions(screen.getByLabelText(/^Unit/), 'ml');
    await user.type(screen.getByLabelText(/Proposed MRP/), '650');
    await user.click(screen.getByRole('button', { name: 'Submit Product Request' }));
    expect(screen.getByText('A2 Desi Ghee')).toBeInTheDocument();
    reqView.unmount();

    renderRoute('/shopkeeper/profile');
    const shopNameInput = screen.getByLabelText(/^Shop Name/);
    expect(shopNameInput).toBeDisabled();
    await user.click(screen.getByRole('button', { name: 'Edit profile' }));
    await user.type(shopNameInput, 'Green Valley Supermart');
    await user.type(screen.getByLabelText(/^Name\s*\*?$/), 'Approved Owner');
    await user.type(screen.getByLabelText(/^Username\s*\*?$/), 'shop_approved');
    await user.type(screen.getByLabelText(/^Email\s*\*?$/), 'approved@shop.in');
    await user.type(screen.getByLabelText(/^Contact\s*\*?$/), '9876543210');
    await user.type(screen.getByLabelText(/^Address\s*\*?$/), '12 FC Road');
    await user.click(screen.getByRole('button', { name: 'Save Profile' }));
    expect(screen.getByText('Profile details updated.')).toBeInTheDocument();
  });
});

describe('Delivery Partner Access Gate & Routes', () => {
  it.each(['/delivery', '/delivery/orders', '/delivery/earnings', '/delivery/profile'])(
    'redirects %s to Delivery Partner Sign In when not logged in',
    (protectedPath) => {
      renderRoute(protectedPath);
      expect(screen.getByRole('heading', { name: 'Delivery Partner Sign In' })).toBeInTheDocument();
    }
  );

  it('requires user login on DeliveryRegisterPage, delivers credentials after Admin approval, and unlocks /delivery', async () => {
    const user = userEvent.setup();

    const custLogin = renderRoute('/login?redirect=/delivery/register');
    await user.type(screen.getByLabelText('Email'), 'neha.rider@freshcart.in');
    await user.type(screen.getByLabelText('Password'), 'secret123');
    await user.click(screen.getByRole('button', { name: 'Sign In' }));

    const formArea = screen.getByRole('main');
    expect(within(formArea).getByLabelText(/Full Name/)).toHaveValue('');
    await user.type(within(formArea).getByLabelText(/Full Name/), 'Neha Rider');
    await user.type(within(formArea).getByLabelText(/Mobile Number/), '9876500099');
    await user.type(within(formArea).getByLabelText(/Email/), 'neha@rider.in');
    await user.type(within(formArea).getByLabelText(/Residential Address/), 'Wakad Road');
    await user.type(within(formArea).getByLabelText(/City/), 'Pune');
    await user.type(within(formArea).getByLabelText(/Pincode/), '411001');
    await user.type(within(formArea).getByLabelText(/Vehicle Number/), 'MH-12-XY-9090');
    await user.type(within(formArea).getByLabelText(/Driving License Number/), 'MH12-20230099881');
    await user.click(within(formArea).getByRole('button', { name: 'Submit Details' }));
    expect(screen.getByText('Delivery Partner Request Submitted')).toBeInTheDocument();
    custLogin.unmount();

    authenticateAdmin();
    const admin = renderRoute('/admin/delivery-partners');
    await user.click(screen.getByRole('button', { name: 'Approve' }));
    admin.unmount();

    const notifView = renderRoute('/notifications');
    const usernameValue = screen.getByText(/^rider_neharider_/).textContent;
    const passwordValue = screen.getByText(/^Rider@/).textContent;
    notifView.unmount();

    renderRoute('/delivery/login');
    await user.type(screen.getByLabelText(/Delivery Partner Username or Email/), usernameValue);
    await user.type(screen.getByLabelText(/Password/), passwordValue);
    await user.click(screen.getByRole('button', { name: 'Sign In to Delivery Panel' }));
    expect(screen.getByRole('heading', { name: 'Delivery Overview' })).toBeInTheDocument();
  });

  it('keeps DeliveryProfilePage read-only until Edit profile is clicked and updates availability', async () => {
    authenticateDelivery();
    const user = userEvent.setup();
    renderRoute('/delivery/profile');

    const availability = screen.getByLabelText('Availability');
    expect(availability).toBeDisabled();
    expect(availability).toHaveValue('available');

    await user.click(screen.getByRole('button', { name: 'Edit profile' }));
    expect(availability).toBeEnabled();
    await user.selectOptions(availability, 'offline');
    await user.click(screen.getByRole('button', { name: 'Save Profile' }));

    expect(screen.getByText('Profile details updated.')).toBeInTheDocument();
    expect(screen.getByText('Status: Offline')).toBeInTheDocument();
  });
});

describe('Fallback Route', () => {
  it('renders NotFoundPage for unknown URLs', () => {
    renderRoute('/unknown/route');
    expect(screen.getByRole('heading', { name: 'Page Not Found' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Back to Home' })).toHaveAttribute('href', '/');
  });
});
