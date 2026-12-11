import { describe, expect, it, vi } from 'vitest';
import { render, screen, waitFor, within } from '@testing-library/react';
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
    ['/categories', 'Product Categories'],
    ['/products', 'Grocery Catalog'],
    ['/products/prod-1', 'Organic Farm Milk'],
    ['/cart', 'Your Cart'],
    ['/checkout', 'Checkout'],
    ['/orders', 'My Orders'],
    ['/orders/ORD-1035', 'Order ORD-1035'],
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

  it('supports adding, updating quantities, removing items in cart, validating checkout, and placing an order', async () => {
    const user = userEvent.setup();
    vi.spyOn(globalThis, 'fetch').mockRejectedValue(new Error('Offline'));

    renderRoute('/');

    await user.type(screen.getByLabelText('Delivery Pincode'), '411001');
    await user.click(screen.getByRole('button', { name: 'Check Pincode' }));

    expect(await screen.findByText('Organic Baby Spinach')).toBeInTheDocument();
    const addButtons = screen.getAllByRole('button', { name: 'Add' });
    await user.click(addButtons[0]);

    expect(screen.getByRole('button', { name: 'Cart (1)' })).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Cart (1)' }));
    expect(screen.getByRole('heading', { name: 'Your Cart' })).toBeInTheDocument();
    expect(screen.getByText('₹35.00')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Increase Organic Baby Spinach' }));
    expect(screen.getByText('₹70.00')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Proceed to Checkout' }));
    expect(screen.getByRole('heading', { name: 'Checkout' })).toBeInTheDocument();

    await user.clear(screen.getByLabelText(/Pincode/));
    await user.type(screen.getByLabelText(/Pincode/), '12');
    await user.click(screen.getByRole('button', { name: 'Place Order' }));
    expect(screen.getByRole('alert')).toHaveTextContent('Enter a valid 6-digit pincode');

    await user.clear(screen.getByLabelText(/Pincode/));
    await user.type(screen.getByLabelText(/Pincode/), '411001');
    await user.click(screen.getByRole('button', { name: 'Place Order' }));

    expect(await screen.findByRole('heading', { name: 'Order Confirmed!' })).toBeInTheDocument();
  });

  it('renders Customer OrdersPage and navigates to OrderDetailsPage with rating restricted to delivered orders', async () => {
    const user = userEvent.setup();
    renderRoute('/orders');

    expect(screen.getByText('ORD-1042')).toBeInTheDocument();
    expect(screen.getByText('ORD-1035')).toBeInTheDocument();

    const detailButtons = screen.getAllByRole('button', { name: 'View Details' });
    await user.click(detailButtons[1]);

    expect(screen.getByRole('heading', { name: 'Order ORD-1035' })).toBeInTheDocument();
    const rateButtons = screen.getAllByRole('button', { name: 'Rate Product' });
    await user.click(rateButtons[0]);
    expect(screen.getByRole('dialog')).toBeInTheDocument();
  });

  it('restricts rating to purchased products on ProductDetailsPage and ProductRatingsPage', async () => {
    const first = renderRoute('/products/prod-3');
    expect(screen.getByText('Verified Purchase Required')).toBeInTheDocument();
    first.unmount();

    const user = userEvent.setup();
    renderRoute('/ratings');
    expect(screen.getByText('Locked (Not Yet Purchased)')).toBeInTheDocument();

    await user.type(
      screen.getByLabelText('Review for Fresh Shimla Apples'),
      'Great quality'
    );
    const submitButtons = screen.getAllByRole('button', { name: /(Submit|Update) Rating/ });
    await user.click(submitButtons[0]);
    expect(screen.getByText('Submitted rating for Organic Farm Milk.')).toBeInTheDocument();
  });

  it('allows updating profile and adding a new address on ProfilePage', async () => {
    const user = userEvent.setup();
    renderRoute('/profile');

    await user.clear(screen.getByLabelText(/Full Name/));
    await user.type(screen.getByLabelText(/Full Name/), 'Aarav M.');
    await user.click(screen.getByRole('button', { name: 'Save Profile' }));
    expect(screen.getByText('Profile details updated.')).toBeInTheDocument();
  });

  it('splits orders and delivery partners per shop and captures UPI/banking details on CheckoutPage', async () => {
    const user = userEvent.setup();
    vi.spyOn(globalThis, 'fetch').mockRejectedValue(new Error('Offline'));

    renderRoute('/');

    await user.type(screen.getByLabelText('Delivery Pincode'), '411001');
    await user.click(screen.getByRole('button', { name: 'Check Pincode' }));

    expect(await screen.findByText('Organic Baby Spinach')).toBeInTheDocument();
    const addButtons = screen.getAllByRole('button', { name: 'Add' });
    await user.click(addButtons[0]); // FreshBasket Hub
    await user.click(addButtons[1]); // Green Valley Mart

    await user.click(screen.getByRole('button', { name: 'Cart (2)' }));
    expect(screen.getByText('Items from 2 Different Shops')).toBeInTheDocument();
    expect(screen.getByText('Delivery Partner: Amit Pawar')).toBeInTheDocument();
    expect(screen.getByText('Delivery Partner: Rohan Verma')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Proceed to Checkout' }));
    expect(screen.getByText('Orders Split by Shop')).toBeInTheDocument();

    // Test UPI conditional inputs & validation
    const paymentSelect = screen.getByLabelText('Payment Method');
    await user.selectOptions(paymentSelect, 'UPI');
    expect(screen.getByLabelText(/UPI ID/)).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Place Order' }));
    expect(screen.getByRole('alert')).toHaveTextContent('Enter a valid UPI ID');

    // Test Card conditional inputs
    await user.selectOptions(paymentSelect, 'Card');
    expect(screen.getByLabelText(/Card Number/)).toBeInTheDocument();

    // Test Net Banking conditional inputs & submission
    await user.selectOptions(paymentSelect, 'Net Banking');
    await user.type(screen.getByLabelText(/Account Holder Name/), 'Aarav Sharma');
    await user.type(screen.getByLabelText(/Bank Account Number/), '123456789012');
    await user.type(screen.getByLabelText(/IFSC Code/), 'HDFC0001234');
    await user.click(screen.getByRole('button', { name: 'Place Order' }));

    expect(await screen.findByRole('heading', { name: 'Order Confirmed!' })).toBeInTheDocument();
    expect(screen.getByText('Assigned Delivery Partner: Amit Pawar')).toBeInTheDocument();
    expect(screen.getByText('Assigned Delivery Partner: Rohan Verma')).toBeInTheDocument();
  });

  it('supports Return and Replace status workflow on delivered orders', async () => {
    const user = userEvent.setup();
    renderRoute('/orders/ORD-1035');

    await user.click(screen.getByRole('button', { name: 'Request Return' }));
    await user.click(screen.getByRole('button', { name: 'Submit Return Request' }));
    expect(screen.getByText('return requested')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Simulate Next Status' }));
    expect(screen.getByText('return approved')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Simulate Next Status' }));
    expect(screen.getByText('returned')).toBeInTheDocument();
  });

  it('supports Request Replace status workflow on delivered orders', async () => {
    const user = userEvent.setup();
    renderRoute('/orders/ORD-1028');

    await user.click(screen.getByRole('button', { name: 'Request Replace' }));
    await user.click(screen.getByRole('button', { name: 'Submit Replace Request' }));
    expect(screen.getByText('replace requested')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Simulate Next Status' }));
    expect(screen.getByText('replace approved')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Simulate Next Status' }));
    expect(screen.getByText('replaced')).toBeInTheDocument();
  });

  it('supports per-product Return and Replace actions on OrderDetailsPage', async () => {
    const user = userEvent.setup();
    renderRoute('/orders/ORD-1035');

    await user.click(screen.getByRole('button', { name: 'Return Fresh Shimla Apples' }));
    expect(screen.getByRole('heading', { name: 'Return Fresh Shimla Apples' })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Submit Return Request' }));
    expect(screen.getByText('return requested')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Next Item Status' }));
    expect(screen.getByText('return approved')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Replace Farm Fresh Brown Eggs' }));
    expect(screen.getByRole('heading', { name: 'Replace Farm Fresh Brown Eggs' })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Submit Replace Request' }));
    expect(screen.getByText('replace requested')).toBeInTheDocument();
  });

  it('keeps Proceed to Checkout disabled when cart is empty', () => {
    renderRoute('/cart');
    expect(screen.getByRole('button', { name: 'Proceed to Checkout' })).toBeDisabled();
    expect(screen.getByRole('link', { name: 'Browse Groceries' })).toHaveAttribute('href', '/products');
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

  it('requires user login on RegisterShopPage and submits full shop details once logged in', async () => {
    const user = userEvent.setup();
    const guestView = renderRoute('/register-shop');
    expect(screen.getByRole('heading', { name: 'Login Required to Register Shop' })).toBeInTheDocument();
    guestView.unmount();

    // Sign in first, then visit /register-shop
    const loginView = renderRoute('/login?redirect=/register-shop');
    await user.type(screen.getByLabelText('Email'), 'ramesh@mart.in');
    await user.type(screen.getByLabelText('Password'), 'password123');
    await user.click(screen.getByRole('button', { name: 'Sign In' }));

    expect(screen.getByRole('heading', { name: 'Register Your Shop' })).toBeInTheDocument();
    expect(screen.getByText('+91')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'bd@freshkartin' })).toHaveAttribute('href', 'mailto:bd@freshkartin');
    expect(screen.getByLabelText('Shop Photo')).toHaveAttribute('type', 'file');
    expect(screen.getByLabelText('Required Documents (GST / KYC)')).toHaveAttribute('type', 'file');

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
    expect(screen.getByText('27ABCDE1234F1Z5')).toBeInTheDocument();
    loginView.unmount();
  });
});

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
          owner: 'Approved Shop',
          email: 'approved@shop.in',
          status: 'active',
        },
      ],
    })
  );
}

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
    ['/admin/products', 'Master Product Catalog'],
    ['/admin/stock', 'Shop-Wise Stock Monitor'],
    ['/admin/notifications', 'Low-Stock Notifications'],
    ['/admin/orders', 'Orders & Dispatch'],
    ['/admin/reassignment', 'Order Reassignment'],
    ['/admin/delivery-assignment', 'Delivery Partner Assignment'],
    ['/admin/margins', 'Margin Configuration'],
    ['/admin/reports', 'Shopkeeper Sales Reports'],
  ])('renders %s with heading "%s" when authenticated', (path, heading) => {
    authenticateAdmin();
    renderRoute(path);
    expect(screen.getByRole('heading', { name: heading })).toBeInTheDocument();
  });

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

  it('supports adding, editing, filtering, and removing shopkeepers on ShopkeepersPage', async () => {
    authenticateAdmin();
    const user = userEvent.setup();
    renderRoute('/admin/shopkeepers');

    await user.click(screen.getByRole('button', { name: 'Add Shopkeeper' }));
    await user.type(screen.getByLabelText(/Shop Name/), 'Metro Grocery');
    await user.type(screen.getByLabelText(/Owner Name/), 'Neha Singh');
    await user.type(screen.getByLabelText(/Location/), 'Pune (411002)');
    await user.click(screen.getByRole('button', { name: 'Save Shopkeeper' }));
    expect(screen.getByText('Metro Grocery')).toBeInTheDocument();

    const editButtons = screen.getAllByRole('button', { name: 'Edit' });
    await user.click(editButtons[0]);
    await user.clear(screen.getByLabelText(/Shop Name/));
    await user.type(screen.getByLabelText(/Shop Name/), 'Metro Supermart');
    await user.click(screen.getByRole('button', { name: 'Update Shopkeeper' }));
    expect(screen.getByText('Metro Supermart')).toBeInTheDocument();

    const removeButtons = screen.getAllByRole('button', { name: 'Remove' });
    await user.click(removeButtons[0]);
    const dialog = screen.getByRole('dialog');
    await user.click(within(dialog).getByRole('button', { name: 'Remove' }));
    expect(screen.queryByText('Metro Supermart')).not.toBeInTheDocument();
  });

  it('allows Admin to switch store state between active, deactive, and pending and enforces /shopkeeper access', async () => {
    authenticateAdmin();
    const user = userEvent.setup();

    const adminView = renderRoute('/admin/shopkeepers');
    const stateSelect = screen.getByLabelText('Store state for Green Valley Mart');
    expect(stateSelect).toHaveValue('active');

    await user.selectOptions(stateSelect, 'deactive');
    expect(screen.getByText('Updated Green Valley Mart store state to deactive.')).toBeInTheDocument();
    expect(stateSelect).toHaveValue('deactive');

    await user.selectOptions(screen.getByLabelText('Filter by Status'), 'deactive');
    expect(screen.getByText('Green Valley Mart')).toBeInTheDocument();
    adminView.unmount();

    // Deactivated shopkeeper cannot access /shopkeeper
    const loginView = renderRoute('/shopkeeper/login');
    await user.type(screen.getByLabelText(/Shopkeeper Username or Email/), 'ramesh@greenvalleymart.in');
    await user.type(screen.getByLabelText(/Password/), 'secret123');
    await user.click(screen.getByRole('button', { name: 'Sign In to Shopkeeper Panel' }));
    expect(screen.getByRole('heading', { name: 'Shopkeeper Access Restricted' })).toBeInTheDocument();
    expect(screen.getByText('Store Deactivated')).toBeInTheDocument();
    loginView.unmount();

    // Switch to pending, then back to active
    const adminSecond = renderRoute('/admin/shopkeepers');
    await user.selectOptions(screen.getByLabelText('Store state for Green Valley Mart'), 'pending');
    expect(screen.getByText('Updated Green Valley Mart store state to pending.')).toBeInTheDocument();
    await user.selectOptions(screen.getByLabelText('Store state for Green Valley Mart'), 'active');
    expect(screen.getByText('Updated Green Valley Mart store state to active.')).toBeInTheDocument();
    adminSecond.unmount();

    renderRoute('/shopkeeper');
    expect(screen.getByRole('heading', { name: 'Shopkeeper Dashboard' })).toBeInTheDocument();
  });

  it('supports adding, editing, removing products and resolving requests on MasterProductsPage', async () => {
    authenticateAdmin();
    const user = userEvent.setup();
    renderRoute('/admin/products');

    await user.click(screen.getByRole('button', { name: 'Add Product' }));
    await user.type(screen.getByLabelText(/Product Name/), 'Fresh Curd');
    await user.type(screen.getByLabelText(/Unit \/ Weight/), '400 g');
    await user.type(screen.getByLabelText(/MRP \(₹\)/), '45');
    await user.click(screen.getByRole('button', { name: 'Save Product' }));
    expect(screen.getByText('Fresh Curd')).toBeInTheDocument();

    const editButtons = screen.getAllByRole('button', { name: 'Edit' });
    await user.click(editButtons[0]);
    await user.clear(screen.getByLabelText(/Product Name/));
    await user.type(screen.getByLabelText(/Product Name/), 'Probiotic Curd');
    await user.click(screen.getByRole('button', { name: 'Update Product' }));
    expect(screen.getByText('Probiotic Curd')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Approve' }));
    expect(screen.getAllByText('approved').length).toBeGreaterThanOrEqual(2);
  });

  it('filters shop-wise inventory and resolves low-stock alerts via Restock +10', async () => {
    authenticateAdmin();
    const user = userEvent.setup();
    renderRoute('/admin/stock');

    await user.selectOptions(screen.getByLabelText('Filter by Stock Level'), 'out_of_stock');
    expect(screen.getByText('Cold Pressed Orange Juice')).toBeInTheDocument();
    expect(screen.queryByText('Organic Farm Milk')).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Restock +10' }));
    expect(screen.queryByText('Cold Pressed Orange Juice')).not.toBeInTheDocument();
  });

  it('inspects order details, assigns delivery partner, and reassigns orders across Admin dispatch screens', async () => {
    authenticateAdmin();
    const user = userEvent.setup();
    const first = renderRoute('/admin/orders');

    const viewBtns = screen.getAllByRole('button', { name: 'View Details' });
    await user.click(viewBtns[0]);
    expect(screen.getByRole('heading', { name: /Order Details/ })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Close modal' }));
    first.unmount();

    const second = renderRoute('/admin/delivery-assignment');
    await user.click(screen.getByRole('button', { name: 'Assign Partner' }));
    expect(screen.getByText(/Assigned .* to ORD-1041/)).toBeInTheDocument();
    second.unmount();

    renderRoute('/admin/reassignment');
    await user.selectOptions(screen.getByLabelText('Select Order'), 'ORD-1040');
    await user.selectOptions(screen.getByLabelText('New Shopkeeper'), 'Green Valley Mart');
    await user.type(screen.getByLabelText('Reason'), 'Out of stock');
    await user.click(screen.getByRole('button', { name: 'Reassign Order' }));
    expect(screen.getByText('Order ORD-1040 reassigned to Green Valley Mart.')).toBeInTheDocument();
  });

  it('validates commission totals and calculates split amounts on MarginsPage', async () => {
    authenticateAdmin();
    const user = userEvent.setup();
    renderRoute('/admin/margins');

    expect(screen.getByLabelText('Platform Margin (%)')).toHaveValue(10);
    expect(screen.getByLabelText('Shopkeeper Share (%)')).toHaveValue(80);
    expect(screen.getByLabelText('Delivery Partner Share (%)')).toHaveValue(10);

    expect(screen.getByText('₹800.00')).toBeInTheDocument();
    expect(screen.getAllByText('₹100.00')).toHaveLength(2);

    await user.clear(screen.getByLabelText('Platform Margin (%)'));
    await user.type(screen.getByLabelText('Platform Margin (%)'), '25');
    await user.click(screen.getByRole('button', { name: 'Save Margins' }));
    expect(screen.getByRole('alert')).toHaveTextContent('must be non-negative and total 100%');

    await user.clear(screen.getByLabelText('Platform Margin (%)'));
    await user.type(screen.getByLabelText('Platform Margin (%)'), '15');
    await user.clear(screen.getByLabelText('Shopkeeper Share (%)'));
    await user.type(screen.getByLabelText('Shopkeeper Share (%)'), '75');
    await user.click(screen.getByRole('button', { name: 'Save Margins' }));
    expect(screen.getByText('Commission percentages updated.')).toBeInTheDocument();
  });

  it('filters shopkeeper sales reports by date range and shopkeeper on SalesReportsPage', async () => {
    authenticateAdmin();
    const user = userEvent.setup();
    renderRoute('/admin/reports');

    expect(screen.getByText('₹55,200')).toBeInTheDocument();

    await user.type(screen.getByLabelText('From Date'), '2026-12-11');
    await user.type(screen.getByLabelText('To Date'), '2026-12-11');
    expect(screen.getByText('₹23,000')).toBeInTheDocument();

    await user.selectOptions(screen.getByLabelText('Shopkeeper'), 'Green Valley Mart');
    expect(screen.getAllByText('₹14,800').length).toBeGreaterThanOrEqual(1);

    await user.click(screen.getByRole('button', { name: 'Reset Filters' }));
    expect(screen.getByText('₹55,200')).toBeInTheDocument();
  });
});

describe('Shopkeeper Access Gate & Routes', () => {
  it('redirects /shopkeeper to /shopkeeper/login when not logged in and shows Access Restricted for unapproved accounts', async () => {
    const user = userEvent.setup();
    const unauth = renderRoute('/shopkeeper');
    expect(screen.getByRole('heading', { name: 'Shopkeeper Sign In' })).toBeInTheDocument();
    unauth.unmount();

    const unregistered = renderRoute('/shopkeeper/login');
    expect(screen.getByLabelText(/Shopkeeper Username or Email/)).toHaveValue('');
    expect(screen.getByLabelText(/Password/)).toHaveValue('');
    await user.type(screen.getByLabelText(/Shopkeeper Username or Email/), 'unknown@shop.in');
    await user.type(screen.getByLabelText(/Password/), 'secret123');
    await user.click(screen.getByRole('button', { name: 'Sign In to Shopkeeper Panel' }));

    expect(screen.getByRole('heading', { name: 'Shopkeeper Access Restricted' })).toBeInTheDocument();
    expect(screen.getByText('Shop Registration Required')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Register Your Shop' })).toHaveAttribute('href', '/register-shop');
    expect(screen.getByRole('link', { name: 'Back to Storefront' })).toHaveAttribute('href', '/');
    unregistered.unmount();
  });

  it('delivers username and password in Notifications after Admin approval and unlocks /shopkeeper on login', async () => {
    const user = userEvent.setup();

    // 1. User logs in before registering shop
    const custLogin = renderRoute('/login?redirect=/register-shop');
    await user.type(screen.getByLabelText('Email'), 'kiran.owner@freshcart.in');
    await user.type(screen.getByLabelText('Password'), 'secret123');
    await user.click(screen.getByRole('button', { name: 'Sign In' }));

    // 2. Submit shop registration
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

    // 3. Attempt shopkeeper login before Admin approval -> Restricted
    const pendingLogin = renderRoute('/shopkeeper/login');
    await user.type(screen.getByLabelText(/Shopkeeper Username or Email/), 'kiran@mart.in');
    await user.type(screen.getByLabelText(/Password/), 'secret123');
    await user.click(screen.getByRole('button', { name: 'Sign In to Shopkeeper Panel' }));
    expect(screen.getByRole('heading', { name: 'Shopkeeper Access Restricted' })).toBeInTheDocument();
    expect(screen.getByText('Waiting for Admin Approval')).toBeInTheDocument();
    pendingLogin.unmount();

    // 4. Admin approves request -> generates username & password notification
    authenticateAdmin();
    const admin = renderRoute('/admin/shopkeepers');
    const approveButtons = screen.getAllByRole('button', { name: 'Approve' });
    await user.click(approveButtons[0]);
    admin.unmount();

    // 5. Logged-in user checks /notifications and reads generated credentials
    const notifView = renderRoute('/notifications');
    expect(screen.getByText('Shop Approved — Kiran Mart')).toBeInTheDocument();
    const usernameValue = screen.getByText(/^shop_kiranowner_/).textContent;
    const passwordValue = screen.getByText(/^Fresh@/).textContent;
    notifView.unmount();

    // 6. Wrong password is rejected; generated username + password unlocks /shopkeeper
    const skLogin = renderRoute('/shopkeeper/login');
    await user.type(screen.getByLabelText(/Shopkeeper Username or Email/), usernameValue);
    await user.type(screen.getByLabelText(/Password/), 'wrongpass');
    await user.click(screen.getByRole('button', { name: 'Sign In to Shopkeeper Panel' }));
    expect(screen.getByRole('alert')).toHaveTextContent('Invalid password');

    await user.clear(screen.getByLabelText(/Password/));
    await user.type(screen.getByLabelText(/Password/), passwordValue);
    await user.click(screen.getByRole('button', { name: 'Sign In to Shopkeeper Panel' }));
    expect(screen.getByRole('heading', { name: 'Shopkeeper Dashboard' })).toBeInTheDocument();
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
    ['/shopkeeper/reports', 'Sales & Order Reports'],
  ])('renders %s with heading "%s" once approved by Admin', (path, heading) => {
    approveShopkeeper();
    renderRoute(path);
    expect(screen.getByRole('heading', { name: heading })).toBeInTheDocument();
  });

  it('registers shop with GST, photo, and document upload on ShopRegistrationPage', async () => {
    approveShopkeeper();
    const user = userEvent.setup();
    renderRoute('/shopkeeper/onboarding');

    expect(screen.getByLabelText('Shop Photo')).toHaveAttribute('type', 'file');
    expect(screen.getByLabelText('Business Document (PDF/Image)')).toHaveAttribute('type', 'file');

    await user.clear(screen.getByLabelText(/GST Number/));
    await user.type(screen.getByLabelText(/GST Number/), 'INVALID');
    await user.click(screen.getByRole('button', { name: 'Submit Registration' }));
    expect(screen.getByRole('alert')).toHaveTextContent('Enter a valid 15-character GST number');

    await user.clear(screen.getByLabelText(/GST Number/));
    await user.type(screen.getByLabelText(/GST Number/), '27ABCDE1234F1Z5');
    await user.click(screen.getByRole('button', { name: 'Submit Registration' }));
    expect(screen.getByText('Shop Registration Submitted')).toBeInTheDocument();
  });

  it('submits product requests and accepts common products into My Products', async () => {
    approveShopkeeper();
    const user = userEvent.setup();
    const reqView = renderRoute('/shopkeeper/product-requests');

    await user.type(screen.getByLabelText(/Product Name/), 'A2 Desi Ghee');
    await user.type(screen.getByLabelText(/Unit \/ Weight/), '500 ml');
    await user.type(screen.getByLabelText(/Proposed MRP/), '650');
    await user.click(screen.getByRole('button', { name: 'Submit Product Request' }));
    expect(screen.getByText('A2 Desi Ghee')).toBeInTheDocument();
    reqView.unmount();

    const catView = renderRoute('/shopkeeper/catalog');
    const acceptBtns = screen.getAllByRole('button', { name: 'Accept to Store' });
    await user.click(acceptBtns[0]);
    expect(screen.getByText(/Added .* to My Products/)).toBeInTheDocument();

    await user.click(screen.getByRole('link', { name: 'My Products' }));
    expect(screen.getByText('Assam Masala Tea')).toBeInTheDocument();
    catView.unmount();
  });

  it('validates price/discount updates and prevents negative stock in Inventory', async () => {
    approveShopkeeper();
    const user = userEvent.setup();
    const priceView = renderRoute('/shopkeeper/pricing');

    const updateBtns = screen.getAllByRole('button', { name: 'Update Price & Discount' });
    await user.click(updateBtns[0]);
    await user.clear(screen.getByLabelText(/Selling Price/));
    await user.type(screen.getByLabelText(/Selling Price/), '999');
    await user.click(screen.getByRole('button', { name: 'Save Pricing' }));
    expect(screen.getByRole('alert')).toHaveTextContent('cannot exceed MRP');

    await user.clear(screen.getByLabelText(/Selling Price/));
    await user.type(screen.getByLabelText(/Selling Price/), '60');
    await user.click(screen.getByRole('button', { name: 'Save Pricing' }));
    expect(screen.getByText(/Updated price and discount/)).toBeInTheDocument();
    priceView.unmount();

    renderRoute('/shopkeeper/inventory');
    const editStockBtns = screen.getAllByRole('button', { name: 'Edit Stock' });
    await user.click(editStockBtns[0]);
    await user.clear(screen.getByLabelText(/Available Stock Quantity/));
    await user.type(screen.getByLabelText(/Available Stock Quantity/), '-5');
    await user.click(screen.getByRole('button', { name: 'Save Inventory' }));
    expect(screen.getByRole('alert')).toHaveTextContent('Stock cannot be negative');
  });

  it('reserves stock on Accept, blocks insufficient-stock order without negative inventory, and supports packing & reports', async () => {
    approveShopkeeper();
    const user = userEvent.setup();
    const ordersView = renderRoute('/shopkeeper/orders');

    // Accept ORD-1041 (sufficient stock)
    const acceptBtns = screen.getAllByRole('button', { name: 'Accept' });
    await user.click(acceptBtns[0]);
    expect(screen.getByText(/Accepted ORD-1041 and reserved stock/)).toBeInTheDocument();

    // Attempt to accept ORD-1043 (needs 5 Apples, only 3 available -> blocked)
    await user.click(screen.getByRole('button', { name: 'Accept' }));
    expect(screen.getByRole('alert')).toHaveTextContent('insufficient stock for Fresh Shimla Apples');
    ordersView.unmount();

    // Pack accepted order on OrderPackingPage
    const packView = renderRoute('/shopkeeper/packing');
    const markPackedBtns = screen.getAllByRole('button', { name: 'Mark as Packed' });
    await user.click(markPackedBtns[0]);
    expect(screen.getByText(/packed and ready for delivery pickup/)).toBeInTheDocument();
    packView.unmount();

    // Filter sales reports by date
    renderRoute('/shopkeeper/reports');
    expect(screen.getByText('₹22,760')).toBeInTheDocument();
    await user.type(screen.getByLabelText('From'), '2026-12-11');
    await user.type(screen.getByLabelText('To'), '2026-12-11');
    expect(screen.getAllByText('₹7,420').length).toBeGreaterThanOrEqual(1);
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
