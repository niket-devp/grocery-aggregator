import { afterEach, describe, expect, it, vi } from 'vitest';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { NextMemoryRouter } from './NextMemoryRouter';
import TestAppRouter from './TestAppRouter';
import { clearAccessToken, setAccessToken } from '../apiService/apiClient';

function jsonResponse(payload, status = 200) {
  return {
    ok: status >= 200 && status < 300,
    status,
    headers: { get: () => 'application/json' },
    json: async () => payload,
  };
}

function seedAuthenticatedAdminSession() {
  window.sessionStorage.setItem('freshcart-admin-auth', 'true');
  setAccessToken('admin', 'admin-jwt-token');
}

function renderAdminRoute(path) {
  return render(
    <NextMemoryRouter initialEntries={[path]}>
      <TestAppRouter />
    </NextMemoryRouter>
  );
}

function createMockAdminFetch(overrides = {}) {
  const state = {
    shopkeepers: [
      {
        shop_id: 'shop-1',
        user_id: 'u-shop-1',
        shop_name: 'Green Valley Mart',
        owner_name: 'Ramesh Patel',
        email: 'ramesh@greenvalley.in',
        phone: '9876543210',
        gst_number: '27ABCDE1234F1Z5',
        fssai_licence: '11524001000123',
        address: '12 Baner Road',
        city: 'Pune',
        pincode: '411001',
        status: 'pending',
        users: { username: 'shop_ramesh_1234', fullname: 'Ramesh Patel' },
        documents: [
          {
            id: 'doc-1',
            document_type: 'shop_photo',
            file_name: 'storefront.jpg',
            file_url: 'https://cdn.example.com/shops/storefront.jpg',
            verification_status: 'pending',
          },
          {
            id: 'doc-2',
            document_type: 'gst_or_license',
            file_name: 'fssai.pdf',
            file_url: 'https://cdn.example.com/docs/fssai.pdf',
            verification_status: 'approved',
          },
        ],
      },
    ],
    deliveryPartners: [
      {
        id: 'dp-1',
        user_id: 'u-dp-1',
        name: 'Rohan Verma',
        phone: '9876500099',
        city: 'Pune',
        pincode: '411001',
        vehicle_type: 'EV Scooter',
        vehicle_number: 'MH-12-XY-1001',
        license_number: 'MH12-20230011',
        status: 'pending',
        availability: 'offline',
        users: {
          fullname: 'Rohan Verma',
          email: 'rohan@rider.in',
          phone: '9876500099',
          address: 'Wakad Road',
        },
      },
    ],
    categories: [
      { category_id: 'cat-1', name: 'Dairy & Bakery', type: 'Fresh items', slug: 'dairy' },
      { category_id: 'cat-2', name: 'Fruits & Veg', type: 'Fresh items', slug: 'fruits' },
    ],
    products: [
      {
        master_products_id: 'mp-1',
        category_id: 'cat-1',
        name: 'Organic Farm Milk',
        unit: '1 L',
        mrp: 72,
        threshold: 8,
        status: 'active',
        categories: { category_id: 'cat-1', name: 'Dairy & Bakery' },
        product_pincode_rules: [
          { pincode: '411001', access_type: 'allowed' },
        ],
      },
    ],
    permissions: [
      {
        id: 'perm-1',
        shop_id: 'shop-1',
        master_product_id: 'mp-1',
        status: 'pending',
        created_at: '2026-12-16T08:00:00Z',
        shops: { shop_name: 'Green Valley Mart' },
        master_products: { name: 'Organic Farm Milk', mrp: 72, unit: '1 L' },
      },
    ],
    productRequests: [
      {
        id: 'preq-1',
        shop_id: 'shop-1',
        product_name: 'A2 Desi Ghee',
        category_id: 'cat-1',
        unit_label: '500 ml',
        proposed_mrp: 650,
        status: 'pending',
        created_at: '2026-12-17T08:00:00Z',
        shops: { shop_name: 'Green Valley Mart' },
        categories: { name: 'Dairy & Bakery' },
      },
    ],
    stock: [
      {
        shop_products_id: 'sp-1',
        shop_id: 'shop-1',
        master_products_id: 'mp-1',
        quantity: '1 L',
        mrp: 72,
        discount: 4,
        stock: 3,
        min_stock: 5,
        threshold: 8,
        isLowStock: true,
        shops: { shop_id: 'shop-1', shop_name: 'Green Valley Mart' },
        master_products: { name: 'Organic Farm Milk', unit: '1 L', mrp: 72, threshold: 8 },
      },
    ],
    orders: [
      {
        id: 'ord-uuid-1',
        order_code: 'ORD-2001',
        shop_id: 'shop-1',
        status: 'accepted',
        total_amount: 540,
        platform_margin_amount: 54,
        shopkeeper_payout_amount: 432,
        delivery_payout_amount: 54,
        settlement_status: 'pending',
        pincode: '411001',
        created_at: '2026-12-17T09:00:00Z',
        address_snapshot: { street: '21 MG Road', city: 'Pune', pincode: '411001' },
        users: { fullname: 'Aarav Sharma', phone: '9876543210' },
        shops: { shop_name: 'Green Valley Mart', pincode: '411001' },
        order_items: [
          { product_name_snapshot: 'Organic Farm Milk', unit_snapshot: '1 L', quantity: 2, unit_price: 68 },
        ],
        delivery_assignments: [
          { id: 'da-1', assignment_status: 'assigned', delivery_partners: { id: 'dp-1', name: 'Rohan Verma' } },
        ],
      },
    ],
    margins: [
      { id: 'm-global', category_id: null, platform_percent: 12, shopkeeper_percent: 78, delivery_percent: 10 },
      {
        id: 'm-cat-1',
        category_id: 'cat-1',
        platform_percent: 8,
        shopkeeper_percent: 82,
        delivery_percent: 10,
        categories: { category_id: 'cat-1', name: 'Dairy & Bakery' },
      },
    ],
    pincodeNeighbors: [
      {
        pincode_neighbors_id: 'pn-1',
        source_pincode: '411001',
        nearest_pincode: '411004',
        distance_km: 2.4,
        priority_rank: 1,
      },
    ],
    revenueReport: [
      {
        shopId: 'shop-1',
        shopName: 'Green Valley Mart',
        totalOrders: 1,
        cancelledOrders: 0,
        returnedOrders: 0,
        grossSales: 540,
        platformCommission: 54,
        shopkeeperEarnings: 432,
        deliveryEarnings: 54,
      },
    ],
    customers: [],
    ...overrides,
  };

  const calls = [];
  const fetchSpy = vi.spyOn(globalThis, 'fetch').mockImplementation(async (url, options = {}) => {
    const u = String(url);
    const method = (options.method || 'GET').toUpperCase();
    const parsedBody = options.body ? JSON.parse(options.body) : null;
    calls.push({ url: u, method, body: parsedBody, headers: options.headers || {} });

    if (u.includes('/api/admin/shopkeepers') && method === 'GET') {
      return jsonResponse({ success: true, data: { shopkeepers: state.shopkeepers } });
    }
    if (u.endsWith('/api/admin/shopkeepers') && method === 'POST') {
      const created = {
        shop_id: 'shop-2',
        shop_name: parsedBody.shopName,
        owner_name: parsedBody.ownerName,
        email: parsedBody.email,
        phone: parsedBody.phone,
        address: parsedBody.address,
        city: parsedBody.city,
        pincode: parsedBody.pincode,
        status: 'active',
      };
      state.shopkeepers = [created, ...state.shopkeepers];
      return jsonResponse({ success: true, data: { shopkeeper: created, tempPassword: 'Fresh@8899' } }, 201);
    }
    if (/\/api\/admin\/shopkeepers\/[^/]+\/status$/.test(u) && method === 'PATCH') {
      const id = u.split('/').slice(-2, -1)[0];
      const existing = state.shopkeepers.find((s) => s.shop_id === id);
      const updated = { ...existing, status: parsedBody.status };
      state.shopkeepers = state.shopkeepers.map((s) => (s.shop_id === id ? updated : s));
      return jsonResponse({ success: true, data: { shopkeeper: updated } });
    }
    if (/\/api\/admin\/shopkeepers\/[^/]+$/.test(u) && method === 'PATCH') {
      const id = u.split('/').pop();
      const existing = state.shopkeepers.find((s) => s.shop_id === id);
      const updated = {
        ...existing,
        shop_name: parsedBody.shopName ?? existing.shop_name,
        owner_name: parsedBody.ownerName ?? existing.owner_name,
        city: parsedBody.city ?? existing.city,
        status: parsedBody.status ?? existing.status,
      };
      state.shopkeepers = state.shopkeepers.map((s) => (s.shop_id === id ? updated : s));
      return jsonResponse({ success: true, data: { shopkeeper: updated } });
    }
    if (/\/api\/admin\/shopkeepers\/[^/]+$/.test(u) && method === 'DELETE') {
      const id = u.split('/').pop();
      state.shopkeepers = state.shopkeepers.filter((s) => s.shop_id !== id);
      return jsonResponse({ success: true, data: { deleted: true } });
    }

    if (u.includes('/api/admin/delivery-partners') && method === 'GET') {
      return jsonResponse({ success: true, data: { deliveryPartners: state.deliveryPartners } });
    }
    if (u.endsWith('/api/admin/delivery-partners') && method === 'POST') {
      const created = {
        id: 'dp-2',
        name: parsedBody.name,
        phone: parsedBody.phone,
        city: parsedBody.city,
        pincode: parsedBody.pincode,
        vehicle_type: parsedBody.vehicleType,
        vehicle_number: parsedBody.vehicleNumber,
        status: 'active',
        users: { email: parsedBody.email },
      };
      state.deliveryPartners = [created, ...state.deliveryPartners];
      return jsonResponse({ success: true, data: { deliveryPartner: created, tempPassword: 'Fresh@7766' } }, 201);
    }
    if (/\/api\/admin\/delivery-partners\/[^/]+\/status$/.test(u) && method === 'PATCH') {
      const id = u.split('/').slice(-2, -1)[0];
      const existing = state.deliveryPartners.find((p) => p.id === id);
      const updated = { ...existing, status: parsedBody.status };
      return jsonResponse({ success: true, data: { deliveryPartner: updated } });
    }
    if (/\/api\/admin\/delivery-partners\/[^/]+$/.test(u) && method === 'DELETE') {
      return jsonResponse({ success: true, data: { deleted: true } });
    }

    if (u.endsWith('/api/admin/products') && method === 'GET') {
      return jsonResponse({ success: true, data: { categories: state.categories, products: state.products } });
    }
    if (u.endsWith('/api/admin/products') && method === 'POST') {
      const cat = state.categories.find((c) => c.category_id === parsedBody.categoryId) || state.categories[0];
      const created = {
        master_products_id: 'mp-2',
        category_id: parsedBody.categoryId,
        name: parsedBody.name,
        unit: parsedBody.unit,
        mrp: parsedBody.mrp,
        threshold: parsedBody.threshold,
        status: 'active',
        categories: cat,
        product_pincode_rules: [],
      };
      state.products = [created, ...state.products];
      return jsonResponse({ success: true, data: { product: created } }, 201);
    }
    if (/\/api\/admin\/products\/[^/]+\/pincode-rules$/.test(u) && method === 'PUT') {
      return jsonResponse({ success: true, data: { rule: { ...parsedBody } } });
    }
    if (/\/api\/admin\/products\/[^/]+$/.test(u) && method === 'DELETE') {
      return jsonResponse({ success: true, data: { deleted: true } });
    }

    if (u.includes('/api/admin/pincode-neighbors') && method === 'GET') {
      return jsonResponse({ success: true, data: { neighbors: state.pincodeNeighbors } });
    }
    if (u.endsWith('/api/admin/pincode-neighbors') && method === 'POST') {
      const created = {
        pincode_neighbors_id: 'pn-2',
        source_pincode: parsedBody.sourcePincode,
        nearest_pincode: parsedBody.nearestPincode,
        distance_km: parsedBody.distanceKm,
        priority_rank: 1,
      };
      return jsonResponse({ success: true, data: { neighbor: created } }, 201);
    }
    if (/\/api\/admin\/pincode-neighbors\/[^/]+$/.test(u) && method === 'DELETE') {
      return jsonResponse({ success: true, data: { deleted: true } });
    }

    if (u.endsWith('/api/admin/requests') && method === 'GET') {
      return jsonResponse({
        success: true,
        data: { permissions: state.permissions, productRequests: state.productRequests },
      });
    }
    if (/\/api\/admin\/(permissions|product-requests)\/[^/]+$/.test(u) && method === 'PATCH') {
      return jsonResponse({ success: true, data: { permission: { status: parsedBody.status } } });
    }

    if (u.includes('/api/admin/stock/notify') && method === 'POST') {
      return jsonResponse({ success: true, data: { notification: { id: 'notif-stock-1' } } }, 201);
    }
    if (u.includes('/api/admin/stock') && method === 'GET') {
      return jsonResponse({ success: true, data: { stock: state.stock } });
    }

    if (u.includes('/api/admin/orders') && method === 'GET') {
      return jsonResponse({ success: true, data: { orders: state.orders } });
    }

    if (u.endsWith('/api/admin/margins') && method === 'GET') {
      return jsonResponse({ success: true, data: { margins: state.margins } });
    }
    if (u.endsWith('/api/admin/margins') && method === 'PUT') {
      return jsonResponse({ success: true, data: { margin: parsedBody } });
    }

    if (u.includes('/api/admin/reports/revenue') && method === 'GET') {
      return jsonResponse({ success: true, data: { report: state.revenueReport } });
    }

    if (u.includes('/api/admin/customers') && method === 'GET') {
      return jsonResponse({ success: true, data: { customers: state.customers } });
    }

    return jsonResponse({ success: false, error: { message: `Unhandled URL ${method} ${u}` } }, 404);
  });

  return { fetchSpy, calls, state };
}

describe('Module 2: Admin Portal API Wiring', () => {
  afterEach(() => {
    vi.restoreAllMocks();
    clearAccessToken('admin');
    window.sessionStorage.clear();
  });

  it('hydrates AdminDashboardPage KPIs and low-stock alerts from backend Admin APIs', async () => {
    seedAuthenticatedAdminSession();
    const { calls } = createMockAdminFetch();

    renderAdminRoute('/admin');

    expect(await screen.findByText(/Low Stock Alert — Green Valley Mart/)).toBeInTheDocument();
    expect(screen.getAllByText(/Organic Farm Milk has 3 units remaining/).length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByText('₹540').length).toBeGreaterThanOrEqual(1);
    expect(calls.some((c) => c.url.includes('/api/admin/shopkeepers'))).toBe(true);
    expect(calls.some((c) => c.url.includes('/api/admin/stock'))).toBe(true);
    expect(calls.some((c) => c.url.includes('/api/admin/orders'))).toBe(true);
  });

  it('executes full Shopkeeper CRUD & approval workflow via /api/admin/shopkeepers endpoints', async () => {
    seedAuthenticatedAdminSession();
    const { calls } = createMockAdminFetch();
    const user = userEvent.setup();

    renderAdminRoute('/admin/shopkeepers');

    expect(await screen.findByText('Green Valley Mart')).toBeInTheDocument();

    // View full shopkeeper details including username, FSSAI license, pincode & documents
    await user.click(screen.getByRole('button', { name: 'View' }));
    const viewDialog = screen.getByRole('dialog');
    expect(within(viewDialog).getByText('shop_ramesh_1234')).toBeInTheDocument();
    expect(within(viewDialog).getByText('11524001000123')).toBeInTheDocument();
    expect(within(viewDialog).getByText('Pune • 411001')).toBeInTheDocument();
    expect(within(viewDialog).getByText('storefront.jpg')).toBeInTheDocument();
    expect(within(viewDialog).getByText('fssai.pdf')).toBeInTheDocument();
    await user.click(within(viewDialog).getByRole('button', { name: 'Close modal' }));

    // Approve pending shopkeeper
    await user.click(screen.getByRole('button', { name: 'Approve' }));
    await waitFor(() => {
      expect(
        calls.some(
          (c) =>
            c.method === 'PATCH' &&
            c.url.includes('/api/admin/shopkeepers/shop-1/status') &&
            c.body?.status === 'active'
        )
      ).toBe(true);
    });

    // Add new shopkeeper
    await user.click(screen.getByRole('button', { name: 'Add Shopkeeper' }));
    await user.type(screen.getByLabelText(/Shop Name/), 'Metro Grocery');
    await user.type(screen.getByLabelText(/Owner Name/), 'Neha Singh');
    await user.type(screen.getByLabelText(/Shopkeeper Email/), 'neha@metro.in');
    await user.type(screen.getByLabelText(/Contact Number/), '9876543211');
    await user.type(screen.getByLabelText(/Shop Address/), '45 FC Road');
    await user.type(screen.getByLabelText(/^Location/), 'Pune');
    await user.type(screen.getByLabelText(/^Pincode/), '411004');
    await user.click(screen.getByRole('button', { name: 'Save Shopkeeper' }));

    expect(await screen.findByText(/Added Metro Grocery/)).toBeInTheDocument();
    expect(screen.getByText(/Fresh@8899/)).toBeInTheDocument();
    expect(
      calls.some(
        (c) =>
          c.method === 'POST' &&
          c.url.endsWith('/api/admin/shopkeepers') &&
          c.body?.shopName === 'Metro Grocery'
      )
    ).toBe(true);

    // Delete first row
    const removeButtons = screen.getAllByRole('button', { name: 'Remove' });
    await user.click(removeButtons[0]);
    const dialog = screen.getByRole('dialog');
    await user.click(within(dialog).getByRole('button', { name: 'Remove' }));

    await waitFor(() => {
      expect(calls.some((c) => c.method === 'DELETE' && c.url.includes('/api/admin/shopkeepers/'))).toBe(
        true
      );
    });
  });

  it('approves, adds, and removes Delivery Partners via /api/admin/delivery-partners endpoints', async () => {
    seedAuthenticatedAdminSession();
    const { calls } = createMockAdminFetch();
    const user = userEvent.setup();

    renderAdminRoute('/admin/delivery-partners');

    expect(await screen.findByText('Rohan Verma')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Approve' }));
    await waitFor(() => {
      expect(
        calls.some(
          (c) =>
            c.method === 'PATCH' &&
            c.url.includes('/api/admin/delivery-partners/dp-1/status') &&
            c.body?.status === 'active'
        )
      ).toBe(true);
    });

    await user.click(screen.getByRole('button', { name: 'Add Delivery Partner' }));
    await user.type(screen.getByLabelText(/Partner Name/), 'Suresh Rider');
    await user.type(screen.getByLabelText(/Partner Email/), 'suresh@rider.in');
    await user.type(screen.getByLabelText(/Contact Number/), '9876500111');
    await user.type(screen.getByLabelText(/Location \/ Zone/), 'Pune');
    await user.type(screen.getByLabelText(/^Pincode/), '411001');
    await user.click(screen.getByRole('button', { name: 'Save Partner' }));

    expect(await screen.findByText(/Added Suresh Rider/)).toBeInTheDocument();
    expect(
      calls.some(
        (c) =>
          c.method === 'POST' &&
          c.url.endsWith('/api/admin/delivery-partners') &&
          c.body?.name === 'Suresh Rider'
      )
    ).toBe(true);
  });

  it('manages Master Products, Pincode Rules, Permission/New Product Requests, and 1-Level Nearest Pincodes', async () => {
    seedAuthenticatedAdminSession();
    const { calls } = createMockAdminFetch();
    const user = userEvent.setup();

    renderAdminRoute('/admin/products');

    expect((await screen.findAllByText('Organic Farm Milk')).length).toBeGreaterThanOrEqual(1);
    expect(screen.getByText('A2 Desi Ghee')).toBeInTheDocument();

    // Add Master Product using backend category UUID mapping
    await user.click(screen.getByRole('button', { name: 'Add Product' }));
    await user.type(screen.getByLabelText(/Product Name/), 'Fresh Paneer');
    await user.selectOptions(screen.getByLabelText(/^Unit/), '500 g');
    await user.type(screen.getByLabelText(/MRP \(₹\)/), '120');
    await user.click(screen.getByRole('button', { name: 'Save Product' }));

    await waitFor(() => {
      expect(screen.getByText('Fresh Paneer')).toBeInTheDocument();
    });
    const postProductCall = calls.find(
      (c) => c.method === 'POST' && c.url.endsWith('/api/admin/products')
    );
    expect(postProductCall?.body?.categoryId).toBe('cat-1');
    expect(postProductCall?.body?.unit).toBe('500 g');

    // Configure pincode restriction
    const pincodeBtns = screen.getAllByRole('button', { name: 'Pincodes' });
    await user.click(pincodeBtns[0]);
    await user.type(screen.getByLabelText('Enter 6-Digit Pincode'), '400001');
    await user.click(screen.getByRole('button', { name: 'Restrict Pincode' }));
    await waitFor(() => {
      expect(
        calls.some(
          (c) =>
            c.method === 'PUT' &&
            c.url.includes('/pincode-rules') &&
            c.body?.accessType === 'blocked'
        )
      ).toBe(true);
    });
    await user.click(screen.getByRole('button', { name: 'Close modal' }));

    // Approve both catalog permission and new product request
    const approveBtns = screen.getAllByRole('button', { name: 'Approve' });
    await user.click(approveBtns[0]);
    await user.click(approveBtns[1]);
    await waitFor(() => {
      expect(calls.some((c) => c.url.includes('/api/admin/permissions/perm-1'))).toBe(true);
      expect(calls.some((c) => c.url.includes('/api/admin/product-requests/preq-1'))).toBe(true);
    });

    // Open Nearest Pincode Fallbacks and save 1-level mapping
    await user.click(screen.getByRole('button', { name: /Nearest Pincode Fallbacks/ }));
    await user.type(screen.getByLabelText('Source Pincode'), '400001');
    await user.type(screen.getByLabelText('Nearest Pincode'), '400005');
    await user.click(screen.getByRole('button', { name: 'Save Mapping' }));

    await waitFor(() => {
      expect(
        calls.some(
          (c) =>
            c.method === 'POST' &&
            c.url.endsWith('/api/admin/pincode-neighbors') &&
            c.body?.sourcePincode === '400001'
        )
      ).toBe(true);
    });
  });

  it('sends low-stock alerts via POST /api/admin/stock/notify and persists Global & Category margins', async () => {
    seedAuthenticatedAdminSession();
    const { calls } = createMockAdminFetch();
    const user = userEvent.setup();

    const stockView = renderAdminRoute('/admin/stock');
    expect(await screen.findByText('3 / min 8')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Alert Shopkeeper' }));
    await waitFor(() => {
      expect(
        calls.some(
          (c) =>
            c.method === 'POST' &&
            c.url.includes('/api/admin/stock/notify') &&
            c.body?.shopId === 'shop-1'
        )
      ).toBe(true);
    });
    stockView.unmount();

    const marginView = renderAdminRoute('/admin/margins');
    // Verify global margins synced from backend (12 / 78 / 10)
    await waitFor(() => {
      expect(screen.getByLabelText('Platform Margin (%)')).toHaveValue(12);
    });

    await user.clear(screen.getByLabelText('Category Platform (%)'));
    await user.type(screen.getByLabelText('Category Platform (%)'), '15');
    await user.clear(screen.getByLabelText('Category Shopkeeper (%)'));
    await user.type(screen.getByLabelText('Category Shopkeeper (%)'), '75');
    await user.click(screen.getByRole('button', { name: 'Save Category Margin' }));

    await waitFor(() => {
      expect(
        calls.some(
          (c) =>
            c.method === 'PUT' &&
            c.url.endsWith('/api/admin/margins') &&
            c.body?.categoryId === 'cat-1' &&
            c.body?.platformPercent === 15
        )
      ).toBe(true);
    });
    marginView.unmount();

    // Revenue reports & orders
    renderAdminRoute('/admin/reports');
    await waitFor(() => {
      expect(screen.getAllByText('Green Valley Mart').length).toBeGreaterThanOrEqual(1);
      expect(screen.getAllByText('₹540').length).toBeGreaterThanOrEqual(1);
    });
    await user.type(screen.getByLabelText('From Date'), '2026-12-01');
    await waitFor(() => {
      expect(
        calls.some((c) => c.url.includes('/api/admin/reports/revenue?from=2026-12-01'))
      ).toBe(true);
    });
  });
});
