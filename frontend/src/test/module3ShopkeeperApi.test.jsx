import { afterEach, describe, expect, it, vi } from 'vitest';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { NextMemoryRouter } from './NextMemoryRouter';
import TestAppRouter from './TestAppRouter';
import { clearAccessToken, setAccessToken } from '../api/apiClient';

function jsonResponse(payload, status = 200) {
  return {
    ok: status >= 200 && status < 300,
    status,
    headers: { get: () => 'application/json' },
    json: async () => payload,
  };
}

function seedCustomerBackendSession() {
  window.sessionStorage.setItem(
    'freshcart-customer-auth',
    JSON.stringify({
      isAuthenticated: true,
      customer: {
        id: 'cust-1',
        name: 'Kiran Owner',
        email: 'kiran@mart.in',
        phone: '9876543210',
        addresses: [],
      },
    })
  );
  setAccessToken('customer', 'customer-jwt-token');
}

function seedApprovedShopkeeperBackendSession() {
  window.sessionStorage.setItem(
    'freshcart-shop-access',
    JSON.stringify({
      shopRequests: [
        {
          id: 'shop-1',
          name: 'Green Valley Mart',
          owner: 'Ramesh Patel',
          email: 'ramesh@greenvalley.in',
          status: 'active',
        },
      ],
      submittedRequestId: 'shop-1',
      loggedInShopEmail: 'ramesh@greenvalley.in',
      notifications: [],
      shopStockAlerts: [],
    })
  );
  setAccessToken('shopkeeper', 'shopkeeper-jwt-token');
}

function renderRoute(path) {
  return render(
    <NextMemoryRouter initialEntries={[path]}>
      <TestAppRouter />
    </NextMemoryRouter>
  );
}

function createMockShopkeeperFetch(overrides = {}) {
  const state = {
    myApplication: null,
    shop: {
      shop_id: 'shop-1',
      user_id: 'u-shop-1',
      shop_name: 'Green Valley Mart',
      owner_name: 'Ramesh Patel',
      email: 'ramesh@greenvalley.in',
      phone: '9876543210',
      gst_number: '27ABCDE1234F1Z5',
      address: '12 Baner Road',
      city: 'Pune',
      pincode: '411001',
      opening_hours: { label: '08:00 - 22:00' },
      is_accepting_orders: true,
      status: 'active',
    },
    authUser: {
      user_id: 'u-shop-1',
      fullname: 'Ramesh Patel',
      username: 'shop_ramesh',
      email: 'ramesh@greenvalley.in',
      phone: '9876543210',
      address: '12 Baner Road',
      notification_status: true,
    },
    categories: [
      { category_id: 'cat-1', name: 'Dairy & Bakery', type: 'Fresh items', slug: 'dairy' },
      { category_id: 'cat-2', name: 'Fruits & Veg', type: 'Fresh items', slug: 'fruits' },
    ],
    catalogProducts: [
      {
        master_products_id: 'mp-1',
        category_id: 'cat-1',
        name: 'Organic Farm Milk',
        unit: '1 L',
        mrp: 72,
        threshold: 8,
        categories: { category_id: 'cat-1', name: 'Dairy & Bakery' },
      },
      {
        master_products_id: 'mp-2',
        category_id: 'cat-2',
        name: 'Fresh Shimla Apples',
        unit: '1 kg',
        mrp: 180,
        threshold: 10,
        categories: { category_id: 'cat-2', name: 'Fruits & Veg' },
      },
    ],
    permissions: [],
    productRequests: [
      {
        id: 'preq-1',
        product_name: 'A2 Cultured Ghee',
        category_id: 'cat-1',
        unit_label: '500 ml',
        proposed_mrp: 680,
        notes: 'Popular in Baner',
        status: 'pending',
        created_at: '2026-12-16T08:00:00Z',
        categories: { name: 'Dairy & Bakery' },
      },
    ],
    myProducts: [
      {
        shop_products_id: 'sp-1',
        shop_id: 'shop-1',
        master_products_id: 'mp-1',
        quantity: '1 L',
        mrp: 72,
        discount: 4,
        stock: 15,
        reserved_stock: 0,
        min_stock: 5,
        is_active: true,
        master_products: {
          name: 'Organic Farm Milk',
          unit: '1 L',
          mrp: 72,
          threshold: 8,
          categories: { category_id: 'cat-1', name: 'Dairy & Bakery' },
        },
      },
    ],
    orders: [
      {
        id: 'so-1',
        order_id: 'ord-1',
        shop_id: 'shop-1',
        status: 'placed',
        stock_deducted: false,
        subtotal: 136,
        discount_total: 8,
        total_amount: 136,
        created_at: '2026-12-17T09:00:00Z',
        orders: {
          id: 'ord-1',
          order_code: 'ORD-3001',
          address_snapshot: { street: '45 FC Road', city: 'Pune' },
          pincode: '411004',
          users: { fullname: 'Aarav Sharma', phone: '9876543210' },
          payments: [{ payment_method: 'UPI', payment_status: 'successful' }],
        },
        order_items: [
          {
            id: 'oi-1',
            shop_product_id: 'sp-1',
            product_name_snapshot: 'Organic Farm Milk',
            unit_snapshot: '1 L',
            quantity: 2,
            unit_price: 68,
          },
        ],
      },
    ],
    returns: [
      {
        id: 'ret-1',
        order_id: 'ord-0',
        request_type: 'return',
        reason: 'Damaged seal',
        status: 'approved',
        restocked: false,
        requested_at: '2026-12-16T12:00:00Z',
        orders: {
          order_code: 'ORD-2999',
          users: { fullname: 'Meera Nair', phone: '9876500000' },
        },
        order_items: { product_name_snapshot: 'Organic Farm Milk', quantity: 1 },
      },
    ],
    notifications: [
      {
        id: 'notif-1',
        type: 'low_stock_alert',
        title: 'Low-Stock Alert — Organic Farm Milk',
        message: 'Organic Farm Milk has 3 units remaining.',
        metadata: { stock: 3 },
        is_read: false,
        created_at: '2026-12-17T08:00:00Z',
      },
    ],
    ...overrides,
  };

  const calls = [];
  const fetchSpy = vi.spyOn(globalThis, 'fetch').mockImplementation(async (url, options = {}) => {
    const u = String(url);
    const method = (options.method || 'GET').toUpperCase();
    const parsedBody = options.body ? JSON.parse(options.body) : null;
    calls.push({ url: u, method, body: parsedBody });

    if (u.endsWith('/api/shopkeeper/my-application') && method === 'GET') {
      return jsonResponse({ success: true, data: { shop: state.myApplication } });
    }
    if (u.endsWith('/api/shopkeeper/register') && method === 'POST') {
      state.myApplication = {
        shop_id: 'shop-new',
        shop_name: parsedBody.shopName,
        owner_name: parsedBody.ownerName,
        email: parsedBody.email,
        phone: parsedBody.phone,
        gst_number: parsedBody.gstNumber,
        address: parsedBody.address,
        city: parsedBody.city,
        pincode: parsedBody.pincode,
        status: 'pending',
      };
      return jsonResponse({ success: true, data: { shop: state.myApplication } }, 201);
    }

    if (u.endsWith('/api/shopkeeper/profile') && method === 'GET') {
      return jsonResponse({ success: true, data: { shop: state.shop } });
    }
    if (u.endsWith('/api/shopkeeper/profile') && method === 'PATCH') {
      state.shop = {
        ...state.shop,
        shop_name: parsedBody.shopName ?? state.shop.shop_name,
        gst_number: parsedBody.gstNumber ?? state.shop.gst_number,
        address: parsedBody.address ?? state.shop.address,
        city: parsedBody.city ?? state.shop.city,
        pincode: parsedBody.pincode ?? state.shop.pincode,
        is_accepting_orders:
          parsedBody.isAcceptingOrders ?? state.shop.is_accepting_orders,
      };
      return jsonResponse({ success: true, data: { shop: state.shop } });
    }

    if (u.endsWith('/api/auth/profile') && method === 'GET') {
      return jsonResponse({ success: true, data: { profile: state.authUser } });
    }
    if (u.endsWith('/api/auth/profile') && method === 'PATCH') {
      return jsonResponse({ success: true, data: { profile: { ...state.authUser, ...parsedBody } } });
    }
    if (u.endsWith('/api/auth/notifications') && method === 'GET') {
      return jsonResponse({ success: true, data: { notifications: state.notifications } });
    }
    if (/\/api\/auth\/notifications\/[^/]+\/read$/.test(u) && method === 'PATCH') {
      const id = u.split('/').slice(-2, -1)[0];
      state.notifications = state.notifications.map((n) =>
        n.id === id ? { ...n, is_read: true } : n
      );
      return jsonResponse({ success: true, data: { notification: { id, is_read: true } } });
    }
    if (/\/api\/auth\/notifications\/[^/]+$/.test(u) && method === 'DELETE') {
      const id = u.split('/').pop();
      state.notifications = state.notifications.filter((n) => n.id !== id);
      return jsonResponse({ success: true, data: { notification: { id } } });
    }

    if (u.endsWith('/api/shopkeeper/catalog') && method === 'GET') {
      return jsonResponse({
        success: true,
        data: {
          categories: state.categories,
          products: state.catalogProducts,
          permissions: state.permissions,
        },
      });
    }
    if (u.endsWith('/api/shopkeeper/permissions/request') && method === 'POST') {
      const perm = {
        id: 'perm-new',
        shop_id: 'shop-1',
        master_product_id: parsedBody.masterProductId,
        status: 'pending',
      };
      state.permissions.push(perm);
      return jsonResponse({ success: true, data: { permission: perm } }, 201);
    }

    if (u.endsWith('/api/shopkeeper/product-requests') && method === 'GET') {
      return jsonResponse({ success: true, data: { productRequests: state.productRequests } });
    }
    if (u.endsWith('/api/shopkeeper/product-requests') && method === 'POST') {
      const created = {
        id: 'preq-2',
        product_name: parsedBody.productName,
        category_id: parsedBody.categoryId,
        unit_label: parsedBody.unitLabel,
        proposed_mrp: parsedBody.proposedMrp,
        notes: parsedBody.notes || '',
        status: 'pending',
        created_at: '2026-12-17T10:00:00Z',
        categories: { name: 'Fruits & Veg' },
      };
      state.productRequests = [created, ...state.productRequests];
      return jsonResponse({ success: true, data: { productRequest: created } }, 201);
    }

    if (u.endsWith('/api/shopkeeper/products') && method === 'GET') {
      return jsonResponse({ success: true, data: { products: state.myProducts } });
    }
    if (u.endsWith('/api/shopkeeper/products') && method === 'POST') {
      const master = state.catalogProducts.find(
        (p) => p.master_products_id === parsedBody.masterProductsId
      );
      const created = {
        shop_products_id: 'sp-2',
        shop_id: 'shop-1',
        master_products_id: parsedBody.masterProductsId,
        quantity: parsedBody.quantity,
        mrp: parsedBody.mrp,
        discount: parsedBody.discount || 0,
        stock: parsedBody.stock || 10,
        reserved_stock: 0,
        min_stock: parsedBody.minStock || 5,
        is_active: true,
        master_products: master,
      };
      state.myProducts = [created, ...state.myProducts];
      return jsonResponse({ success: true, data: { product: created } }, 201);
    }
    if (/\/api\/shopkeeper\/products\/[^/]+$/.test(u) && method === 'PATCH') {
      const id = u.split('/').pop();
      const target = state.myProducts.find((p) => p.shop_products_id === id);
      const updated = {
        ...target,
        quantity: parsedBody.quantity ?? target.quantity,
        mrp: parsedBody.mrp ?? target.mrp,
        discount: parsedBody.discount ?? target.discount,
        stock: parsedBody.stock ?? target.stock,
        min_stock: parsedBody.minStock ?? target.min_stock,
      };
      state.myProducts = state.myProducts.map((p) => (p.shop_products_id === id ? updated : p));
      return jsonResponse({ success: true, data: { product: updated } });
    }
    if (/\/api\/shopkeeper\/products\/[^/]+$/.test(u) && method === 'DELETE') {
      const id = u.split('/').pop();
      state.myProducts = state.myProducts.filter((p) => p.shop_products_id !== id);
      return jsonResponse({ success: true, data: { deleted: true } });
    }

    if (u.includes('/api/shopkeeper/orders?tab=returned') && method === 'GET') {
      return jsonResponse({ success: true, data: { orders: state.returns } });
    }
    if (u.endsWith('/api/shopkeeper/orders') && method === 'GET') {
      return jsonResponse({ success: true, data: { orders: state.orders } });
    }
    if (/\/api\/shopkeeper\/orders\/[^/]+\/accept$/.test(u) && method === 'POST') {
      const id = u.split('/').slice(-2, -1)[0];
      state.myProducts = state.myProducts.map((p) =>
        p.shop_products_id === 'sp-1' ? { ...p, stock: p.stock - 2, reserved_stock: 2 } : p
      );
      state.orders = state.orders.map((o) =>
        o.id === id ? { ...o, status: 'accepted', stock_deducted: true } : o
      );
      return jsonResponse({ success: true, data: { shopOrder: state.orders[0] } });
    }
    if (/\/api\/shopkeeper\/orders\/[^/]+\/status$/.test(u) && method === 'PATCH') {
      const id = u.split('/').slice(-2, -1)[0];
      state.orders = state.orders.map((o) =>
        o.id === id ? { ...o, status: parsedBody.status } : o
      );
      return jsonResponse({ success: true, data: { shopOrder: state.orders[0] } });
    }
    if (/\/api\/shopkeeper\/returns\/[^/]+\/receive$/.test(u) && method === 'POST') {
      const id = u.split('/').slice(-2, -1)[0];
      state.returns = state.returns.map((r) =>
        r.id === id ? { ...r, status: 'completed', restocked: true } : r
      );
      state.myProducts = state.myProducts.map((p) =>
        p.shop_products_id === 'sp-1' ? { ...p, stock: p.stock + 1 } : p
      );
      return jsonResponse({ success: true, data: { returnRecord: state.returns[0] } });
    }

    if (u.includes('/api/shopkeeper/reports/sales') && method === 'GET') {
      return jsonResponse({ success: true, data: { orders: state.orders } });
    }

    return jsonResponse({ success: false, error: { message: `Unhandled ${method} ${u}` } }, 404);
  });

  return { fetchSpy, calls, state };
}

describe('Module 3: Shopkeeper Portal API Wiring', () => {
  afterEach(() => {
    vi.restoreAllMocks();
    clearAccessToken('customer');
    clearAccessToken('shopkeeper');
    window.sessionStorage.clear();
  });

  it('submits shop registration to POST /api/shopkeeper/register when logged in as customer', async () => {
    seedCustomerBackendSession();
    const { calls } = createMockShopkeeperFetch();
    const user = userEvent.setup();

    renderRoute('/register-shop');

    await user.type(screen.getByLabelText('Your Name'), 'Kiran Owner');
    await user.type(screen.getByLabelText('Shop Name'), 'Kiran Mart');
    await user.type(screen.getByLabelText('Mobile Number'), '9876500001');
    await user.type(screen.getByLabelText('Email'), 'kiran@mart.in');
    await user.type(screen.getByLabelText('GST Number'), '27ABCDE1234F1Z5');
    await user.type(screen.getByLabelText('Shop Address'), 'MG Road');
    await user.type(screen.getByLabelText('City'), 'Pune');
    await user.type(screen.getByLabelText('Pincode'), '411001');
    await user.click(screen.getByRole('button', { name: 'Submit Details' }));

    expect(await screen.findByText('Shop Registration Request Submitted')).toBeInTheDocument();
    expect(
      calls.some(
        (c) =>
          c.method === 'POST' &&
          c.url.endsWith('/api/shopkeeper/register') &&
          c.body?.shopName === 'Kiran Mart'
      )
    ).toBe(true);
  });

  it('hydrates ShopkeeperDashboardPage KPIs and Admin notifications from backend APIs', async () => {
    seedApprovedShopkeeperBackendSession();
    const { calls } = createMockShopkeeperFetch();

    renderRoute('/shopkeeper');

    expect(await screen.findByText(/Green Valley Mart • Monitor incoming orders/)).toBeInTheDocument();
    expect(screen.getByText('Low-Stock Alert — Organic Farm Milk')).toBeInTheDocument();
    expect(calls.some((c) => c.url.endsWith('/api/shopkeeper/products'))).toBe(true);
    expect(calls.some((c) => c.url.endsWith('/api/shopkeeper/orders'))).toBe(true);
    expect(calls.some((c) => c.url.endsWith('/api/auth/notifications'))).toBe(true);
  });

  it('accepts catalog products, requests permissions, submits new product requests, and updates price/stock', async () => {
    seedApprovedShopkeeperBackendSession();
    const { calls } = createMockShopkeeperFetch();
    const user = userEvent.setup();

    const catalogView = renderRoute('/shopkeeper/catalog');
    expect(await screen.findByText('Fresh Shimla Apples')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Request Permission' }));
    await waitFor(() => {
      expect(
        calls.some(
          (c) =>
            c.method === 'POST' &&
            c.url.endsWith('/api/shopkeeper/permissions/request') &&
            c.body?.masterProductId === 'mp-2'
        )
      ).toBe(true);
    });

    await user.click(screen.getByRole('button', { name: 'Accept to Store' }));
    await waitFor(() => {
      expect(
        calls.some(
          (c) =>
            c.method === 'POST' &&
            c.url.endsWith('/api/shopkeeper/products') &&
            c.body?.masterProductsId === 'mp-2'
        )
      ).toBe(true);
    });
    catalogView.unmount();

    const pricingView = renderRoute('/shopkeeper/pricing');
    const editButtons = await screen.findAllByRole('button', { name: 'Update Price & Discount' });
    await user.click(editButtons[0]);
    const priceInput = screen.getByLabelText(/Selling Price/);
    await user.clear(priceInput);
    await user.type(priceInput, '60');
    await user.click(screen.getByRole('button', { name: 'Save Pricing' }));

    await waitFor(() => {
      expect(
        calls.some(
          (c) =>
            c.method === 'PATCH' &&
            c.url.includes('/api/shopkeeper/products/') &&
            c.body?.discount === 120
        )
      ).toBe(true);
    });
    pricingView.unmount();

    const invView = renderRoute('/shopkeeper/inventory');
    const editStockBtns = await screen.findAllByRole('button', { name: 'Edit Stock' });
    await user.click(editStockBtns[0]);
    const qtyInput = screen.getByLabelText(/Available Stock Quantity/);
    await user.clear(qtyInput);
    await user.type(qtyInput, '25');
    await user.click(screen.getByRole('button', { name: 'Save Inventory' }));

    await waitFor(() => {
      expect(
        calls.some(
          (c) =>
            c.method === 'PATCH' &&
            c.url.includes('/api/shopkeeper/products/') &&
            c.body?.stock === 25
        )
      ).toBe(true);
    });
    invView.unmount();

    // New Product Request using DB category UUID
    renderRoute('/shopkeeper/product-requests');
    expect(await screen.findByText('A2 Cultured Ghee')).toBeInTheDocument();
    await user.type(screen.getByLabelText(/Product Name/), 'Alphonso Mango');
    await user.selectOptions(screen.getByLabelText(/Category/), 'Fruits & Veg');
    await user.type(screen.getByLabelText(/Quantity/), '1');
    await user.selectOptions(screen.getByLabelText(/^Unit/), 'kg');
    await user.type(screen.getByLabelText(/Proposed MRP/), '420');
    await user.click(screen.getByRole('button', { name: 'Submit Product Request' }));

    await waitFor(() => {
      expect(
        calls.some(
          (c) =>
            c.method === 'POST' &&
            c.url.endsWith('/api/shopkeeper/product-requests') &&
            c.body?.categoryId === 'cat-2'
        )
      ).toBe(true);
    });
  });

  it('executes order acceptance, packing, pickup confirmation, return restock, and sales report filters', async () => {
    seedApprovedShopkeeperBackendSession();
    const { calls } = createMockShopkeeperFetch();
    const user = userEvent.setup();

    const ordersView = renderRoute('/shopkeeper/orders');
    expect(await screen.findByText('ORD-3001')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Accept' }));
    await waitFor(() => {
      expect(
        calls.some((c) => c.method === 'POST' && c.url.endsWith('/api/shopkeeper/orders/so-1/accept'))
      ).toBe(true);
    });

    await user.click(await screen.findByRole('button', { name: 'Mark Packed' }));
    await waitFor(() => {
      expect(
        calls.some(
          (c) =>
            c.method === 'PATCH' &&
            c.url.endsWith('/api/shopkeeper/orders/so-1/status') &&
            c.body?.status === 'packed'
        )
      ).toBe(true);
    });

    await user.click(await screen.findByRole('button', { name: 'Confirm Pickup' }));
    await waitFor(() => {
      expect(
        calls.some(
          (c) =>
            c.method === 'PATCH' &&
            c.url.endsWith('/api/shopkeeper/orders/so-1/status') &&
            c.body?.status === 'picked_up'
        )
      ).toBe(true);
    });

    // Receive Return
    await user.click(screen.getByRole('button', { name: 'Receive Return' }));
    await waitFor(() => {
      expect(
        calls.some(
          (c) => c.method === 'POST' && c.url.endsWith('/api/shopkeeper/returns/ret-1/receive')
        )
      ).toBe(true);
    });
    ordersView.unmount();

    // Mark notification read
    const notifView = renderRoute('/shopkeeper/notifications');
    expect(await screen.findByText('Low-Stock Alert — Organic Farm Milk')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Mark Read' }));
    await waitFor(() => {
      expect(
        calls.some(
          (c) => c.method === 'PATCH' && c.url.endsWith('/api/auth/notifications/notif-1/read')
        )
      ).toBe(true);
    });
    await user.click(await screen.findByRole('button', { name: 'Dismiss notification' }));
    await waitFor(() => {
      expect(
        calls.some(
          (c) => c.method === 'DELETE' && c.url.endsWith('/api/auth/notifications/notif-1')
        )
      ).toBe(true);
    });
    notifView.unmount();

    // Filter Sales Report
    renderRoute('/shopkeeper/reports');
    await user.type(screen.getByLabelText('From'), '2026-12-01');
    await waitFor(() => {
      expect(
        calls.some((c) => c.url.includes('/api/shopkeeper/reports/sales?from=2026-12-01'))
      ).toBe(true);
    });
  });

  it('renders distinct layouts for credentials, shop_status_update, and low_stock_alert notifications and enforces username-only backend login', async () => {
    seedApprovedShopkeeperBackendSession();
    const { fetchSpy } = createMockShopkeeperFetch({
      notifications: [
        {
          id: 'notif-creds',
          type: 'shopkeeper_credentials',
          title: 'Shop Approved — Green Valley Mart',
          message: 'Your shop has been approved.',
          metadata: {
            shop_name: 'Green Valley Mart',
            status: 'active',
            username: 'shop_ramesh_4321',
            temporaryPassword: 'Fresh@4321',
          },
          is_read: false,
          created_at: '2026-12-17T08:00:00Z',
        },
        {
          id: 'notif-status',
          type: 'shop_status_update',
          title: 'Shop Status Updated — Green Valley Mart',
          message: 'Your store status changed from "pending" to "active".',
          metadata: {
            shop_name: 'Green Valley Mart',
            status: 'active',
            previous_status: 'pending',
          },
          is_read: true,
          created_at: '2026-12-17T08:05:00Z',
        },
        {
          id: 'notif-stock',
          type: 'low_stock_alert',
          title: 'Low-Stock Alert — Organic Farm Milk',
          message: 'Organic Farm Milk has 3 units remaining.',
          metadata: { productName: 'Organic Farm Milk', stock: 3, threshold: 5 },
          is_read: true,
          created_at: '2026-12-17T08:10:00Z',
        },
      ],
    });

    renderRoute('/shopkeeper/notifications');
    expect(await screen.findByText('Shop Approved — Green Valley Mart')).toBeInTheDocument();
    expect(
      document.querySelector('[data-notification-layout="credentials"]')
    ).toBeInTheDocument();
    expect(
      document.querySelector('[data-notification-layout="status_update"]')
    ).toBeInTheDocument();
    expect(
      document.querySelector('[data-notification-layout="stock_alert"]')
    ).toBeInTheDocument();
    expect(screen.getByText('shop_ramesh_4321')).toBeInTheDocument();
    expect(screen.getByText('Fresh@4321')).toBeInTheDocument();

    const profileView = renderRoute('/shopkeeper/profile');
    expect(await screen.findByText('Shop Approval & Platform Notifications')).toBeInTheDocument();
    expect(screen.getAllByText('Shop Approved — Green Valley Mart').length).toBeGreaterThanOrEqual(1);
    profileView.unmount();
    fetchSpy.mockRestore();

    const user = userEvent.setup();
    const loginSpy = vi.spyOn(globalThis, 'fetch').mockResolvedValue({
      ok: true,
      status: 200,
      headers: { get: () => 'application/json' },
      json: async () => ({
        success: true,
        data: {
          accessToken: 'shop-jwt-only',
          user: {
            user_id: 'u-shop-1',
            username: 'shop_ramesh_4321',
            fullname: 'Ramesh',
            email: 'ramesh@mart.in',
            role: 'shopkeeper',
          },
          shop: { shop_id: 'shop-1', shop_name: 'Green Valley Mart', status: 'active' },
        },
      }),
    });

    renderRoute('/shopkeeper/login');
    await user.type(screen.getByLabelText(/Shopkeeper Username/), 'ramesh@mart.in');
    await user.type(screen.getByLabelText(/Password/), 'Fresh@4321');
    await user.click(screen.getByRole('button', { name: 'Sign In to Shopkeeper Panel' }));
    expect(
      screen.getByText('Sign in with your assigned Shopkeeper username only (email is not allowed).')
    ).toBeInTheDocument();
    expect(loginSpy).not.toHaveBeenCalled();

    await user.clear(screen.getByLabelText(/Shopkeeper Username/));
    await user.type(screen.getByLabelText(/Shopkeeper Username/), 'shop_ramesh_4321');
    await user.click(screen.getByRole('button', { name: 'Sign In to Shopkeeper Panel' }));

    await waitFor(() => {
      expect(
        loginSpy.mock.calls.some(([url, opts]) => {
          if (!String(url).endsWith('/api/auth/login')) return false;
          const body = JSON.parse(opts.body);
          return body.identifier === 'shop_ramesh_4321' && body.portal === 'shopkeeper';
        })
      ).toBe(true);
    });
  });
});
