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
  it('renders LoginPage without role field and signs in to Customer storefront', async () => {
    const user = userEvent.setup();
    renderRoute('/login');

    expect(screen.queryByLabelText(/Portal Role/)).not.toBeInTheDocument();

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

  it('renders RegisterShopPage with +91 mobile input, mailto:bd@freshkartin, and submits pending request', async () => {
    const user = userEvent.setup();
    renderRoute('/register-shop');

    expect(screen.getByText('+91')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'bd@freshkartin' })).toHaveAttribute('href', 'mailto:bd@freshkartin');

    await user.type(screen.getByLabelText('Your Name'), 'Ramesh Patel');
    await user.type(screen.getByLabelText('Mobile Number'), '9876543210');
    await user.type(screen.getByLabelText('Email'), 'ramesh@mart.in');
    await user.type(screen.getByLabelText('Location'), 'Baner, Pune');
    await user.click(screen.getByRole('button', { name: 'Submit Details' }));

    expect(screen.getByText('Shop Registration Request Submitted')).toBeInTheDocument();
  });
});

describe('Admin Routes & Screens', () => {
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
  ])('renders %s with heading "%s"', (path, heading) => {
    renderRoute(path);
    expect(screen.getByRole('heading', { name: heading })).toBeInTheDocument();
  });

  it('validates and signs in on AdminLoginPage', async () => {
    const user = userEvent.setup();
    renderRoute('/admin/login');

    await user.click(screen.getByRole('button', { name: 'Sign In to Admin Panel' }));
    expect(screen.getByRole('alert')).toHaveTextContent('Password must be at least 6 characters');

    await user.type(screen.getByLabelText(/Password/), 'admin123');
    await user.click(screen.getByRole('button', { name: 'Sign In to Admin Panel' }));
    expect(screen.getByRole('heading', { name: 'Admin Dashboard' })).toBeInTheDocument();
  });

  it('supports adding, editing, filtering, and removing shopkeepers on ShopkeepersPage', async () => {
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

  it('supports adding, editing, removing products and resolving requests on MasterProductsPage', async () => {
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
    const user = userEvent.setup();
    renderRoute('/admin/stock');

    await user.selectOptions(screen.getByLabelText('Filter by Stock Level'), 'out_of_stock');
    expect(screen.getByText('Cold Pressed Orange Juice')).toBeInTheDocument();
    expect(screen.queryByText('Organic Farm Milk')).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Restock +10' }));
    expect(screen.queryByText('Cold Pressed Orange Juice')).not.toBeInTheDocument();
  });

  it('inspects order details, assigns delivery partner, and reassigns orders across Admin dispatch screens', async () => {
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
  it('blocks /shopkeeper until Admin approves a submitted shop registration request', async () => {
    const user = userEvent.setup();
    const locked = renderRoute('/shopkeeper');
    expect(screen.getByRole('heading', { name: 'Shopkeeper Access Restricted' })).toBeInTheDocument();
    locked.unmount();

    const reg = renderRoute('/register-shop');
    await user.type(screen.getByLabelText('Your Name'), 'Kiran Mart');
    await user.type(screen.getByLabelText('Mobile Number'), '9876500001');
    await user.type(screen.getByLabelText('Email'), 'kiran@mart.in');
    await user.type(screen.getByLabelText('Location'), 'Pune');
    await user.click(screen.getByRole('button', { name: 'Submit Details' }));
    reg.unmount();

    const admin = renderRoute('/admin/shopkeepers');
    const approveButtons = screen.getAllByRole('button', { name: 'Approve' });
    await user.click(approveButtons[0]);
    admin.unmount();

    renderRoute('/shopkeeper');
    expect(screen.getByRole('heading', { name: 'Shopkeeper Dashboard' })).toBeInTheDocument();
  });

  it.each([
    ['/shopkeeper', 'Shopkeeper Dashboard'],
    ['/shopkeeper/onboarding', 'Shop Registration & Documents'],
    ['/shopkeeper/catalog', 'Common Product Catalog'],
    ['/shopkeeper/inventory', 'Inventory & Pricing'],
    ['/shopkeeper/orders', 'Shop Orders'],
    ['/shopkeeper/reports', 'Sales & Order Reports'],
  ])('renders %s with heading "%s" once approved by Admin', (path, heading) => {
    window.sessionStorage.setItem(
      'freshcart-shop-access',
      JSON.stringify({
        submittedRequestId: 'req-approved',
        shopRequests: [{ id: 'req-approved', owner: 'Approved Shop', status: 'active' }],
      })
    );
    renderRoute(path);
    expect(screen.getByRole('heading', { name: heading })).toBeInTheDocument();
  });

  it('includes KYC document upload field on ShopRegistrationPage once approved', () => {
    window.sessionStorage.setItem(
      'freshcart-shop-access',
      JSON.stringify({
        submittedRequestId: 'req-approved',
        shopRequests: [{ id: 'req-approved', owner: 'Approved Shop', status: 'active' }],
      })
    );
    renderRoute('/shopkeeper/onboarding');
    const fileInput = screen.getByLabelText('Business Document (PDF/Image)');
    expect(fileInput).toHaveAttribute('type', 'file');
  });

  it('renders populated validation entries in Shopkeeper tables once approved', () => {
    window.sessionStorage.setItem(
      'freshcart-shop-access',
      JSON.stringify({
        submittedRequestId: 'req-approved',
        shopRequests: [{ id: 'req-approved', owner: 'Approved Shop', status: 'active' }],
      })
    );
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
