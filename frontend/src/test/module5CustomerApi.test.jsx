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

function seedAuthenticatedCustomerSession() {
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
        address: 'Baner Road, Pune',
        defaultPincode: '411001',
        addresses: [],
      },
    })
  );
  window.sessionStorage.setItem('freshcart-pincode', '411001');
  setAccessToken('customer', 'customer-jwt-token');
}

function renderCustomerRoute(path) {
  return render(
    <NextMemoryRouter initialEntries={[path]}>
      <TestAppRouter />
    </NextMemoryRouter>
  );
}

function createMockCustomerFetch(overrides = {}) {
  const state = {
    addresses: [
      {
        customer_addresses_id: 'addr-1',
        label: 'Home',
        full_name: 'Aarav Sharma',
        phone: '9876543210',
        street: 'Flat 402, Baner Road',
        landmark: 'Near Jupiter Hospital',
        city: 'Pune',
        state: 'Maharashtra',
        pincode: '411001',
        is_default: true,
      },
    ],
    products: [
      {
        id: 'sp-1',
        shopProductId: 'sp-1',
        masterProductId: 'mp-1',
        shopId: 'shop-1',
        shopName: 'Green Valley Mart',
        pincode: '411001',
        name: 'Organic Farm Milk',
        category: 'Dairy & Bakery',
        unit: '1 L',
        mrp: 72,
        price: 68,
        discountPercent: 6,
        stock: 15,
        rating: 4.8,
        reviewCount: 1,
        description: 'Fresh farm A2 milk.',
      },
      {
        id: 'sp-2',
        shopProductId: 'sp-2',
        masterProductId: 'mp-2',
        shopId: 'shop-1',
        shopName: 'Green Valley Mart',
        pincode: '411001',
        name: 'Cold Pressed Orange Juice',
        category: 'Beverages',
        unit: '500 ml',
        mrp: 120,
        price: 110,
        discountPercent: 8,
        stock: 0,
        rating: 4.5,
        reviewCount: 0,
        description: 'Fresh cold-pressed Valencia orange juice.',
      },
    ],
    cartItems: overrides.initialCartItems || [],
    orders: overrides.initialOrders || [
      {
        id: 'ord-uuid-1',
        order_code: 'ORD-202612-1001',
        shop_id: 'shop-1',
        status: 'placed',
        pincode: '411001',
        created_at: '2026-12-18T08:00:00Z',
        subtotal: 136,
        discount_total: 0,
        tax_amount: 6.48,
        delivery_fee: 25,
        total_amount: 161,
        invoice_number: 'INV-202612-1001',
        address_snapshot: {
          full_name: 'Aarav Sharma',
          phone: '9876543210',
          street: 'Flat 402, Baner Road',
          city: 'Pune',
          state: 'Maharashtra',
          pincode: '411001',
        },
        shops: { shop_name: 'Green Valley Mart', gst_number: '27ABCDE1234F1Z5' },
        payments: [{ payment_method: 'COD', payment_status: 'pending' }],
        delivery_assignments: [
          {
            assignment_status: 'assigned',
            delivery_partners: { name: 'Rohan Rider', phone: '9876500099' },
          },
        ],
        order_items: [
          {
            id: 'oi-1',
            shop_product_id: 'sp-1',
            master_product_id: 'mp-1',
            product_name_snapshot: 'Organic Farm Milk',
            unit_snapshot: '1 L',
            quantity: 2,
            unit_price: 68,
            mrp_snapshot: 72,
          },
        ],
        order_status_history: [],
      },
      {
        id: 'ord-uuid-2',
        order_code: 'ORD-202612-0998',
        shop_id: 'shop-1',
        status: 'delivered',
        pincode: '411001',
        created_at: '2026-12-16T09:30:00Z',
        subtotal: 136,
        discount_total: 0,
        tax_amount: 6.48,
        delivery_fee: 25,
        total_amount: 161,
        invoice_number: 'INV-202612-0998',
        address_snapshot: {
          full_name: 'Aarav Sharma',
          phone: '9876543210',
          street: 'Flat 402, Baner Road',
          city: 'Pune',
          state: 'Maharashtra',
          pincode: '411001',
        },
        shops: { shop_name: 'Green Valley Mart', gst_number: '27ABCDE1234F1Z5' },
        payments: [{ payment_method: 'UPI', upi_app: 'Google Pay', upi_id_masked: 'aar***@okaxis', payment_status: 'successful' }],
        delivery_assignments: [
          {
            assignment_status: 'completed',
            delivery_partners: { name: 'Rohan Rider', phone: '9876500099' },
          },
        ],
        order_items: [
          {
            id: 'oi-2',
            shop_product_id: 'sp-1',
            master_product_id: 'mp-1',
            product_name_snapshot: 'Organic Farm Milk',
            unit_snapshot: '1 L',
            quantity: 2,
            unit_price: 68,
            mrp_snapshot: 72,
          },
        ],
        order_status_history: [],
      },
    ],
    notifications: [],
  };

  const calls = [];

  const fetchMock = vi.spyOn(globalThis, 'fetch').mockImplementation(async (url, options = {}) => {
    const method = (options.method || 'GET').toUpperCase();
    const rawUrl = String(url);
    const parsedUrl = new URL(rawUrl, 'http://localhost');
    const path = parsedUrl.pathname;
    const body = options.body ? JSON.parse(options.body) : null;
    calls.push({ method, path, query: parsedUrl.search, body });

    if (path === '/api/auth/notifications' && method === 'GET') {
      return jsonResponse({ data: { notifications: state.notifications } });
    }

    if (path === '/api/customer/products' && method === 'GET') {
      const q = (parsedUrl.searchParams.get('q') || '').toLowerCase();
      const filtered = q
        ? state.products.filter((p) => p.name.toLowerCase().includes(q))
        : state.products;
      return jsonResponse({
        data: {
          products: filtered,
          pagination: { page: 1, limit: 12, totalItems: filtered.length, totalPages: 1 },
          matchedPincode: '411001',
          usedNeighborFallback: false,
        },
      });
    }

    if (path.startsWith('/api/customer/products/') && path.endsWith('/notify') && method === 'POST') {
      const spId = path.split('/')[4];
      return jsonResponse({
        status: 201,
        data: {
          subscription: { id: 'sub-1', shop_product_id: spId, pincode: body?.pincode || '411001' },
        },
      }, 201);
    }

    if (path.startsWith('/api/customer/products/') && method === 'GET') {
      const spId = path.split('/')[4];
      const found = state.products.find((p) => p.shopProductId === spId) || null;
      return jsonResponse({
        data: {
          product: found,
          ratings: [{ id: 'rat-1', rating: 5, comment: 'Very fresh milk!', users: { fullname: 'Priya N.' } }],
        },
      });
    }

    // Addresses CRUD
    if (path === '/api/customer/addresses' && method === 'GET') {
      return jsonResponse({ data: { addresses: state.addresses } });
    }

    if (path === '/api/customer/addresses' && method === 'POST') {
      const created = {
        customer_addresses_id: `addr-${state.addresses.length + 1}`,
        label: body.label || 'Other',
        full_name: body.fullName,
        phone: body.phone,
        street: body.street,
        landmark: body.landmark || '',
        city: body.city,
        state: body.state,
        pincode: body.pincode,
        is_default: Boolean(body.isDefault),
      };
      if (created.is_default) {
        state.addresses = state.addresses.map((a) => ({ ...a, is_default: false }));
      }
      state.addresses = [...state.addresses, created];
      return jsonResponse({ data: { address: created } }, 201);
    }

    if (path.startsWith('/api/customer/addresses/') && method === 'PATCH') {
      const addrId = path.split('/')[4];
      state.addresses = state.addresses.map((a) =>
        a.customer_addresses_id === addrId
          ? {
              ...a,
              ...(body.label !== undefined ? { label: body.label } : {}),
              ...(body.fullName !== undefined ? { full_name: body.fullName } : {}),
              ...(body.phone !== undefined ? { phone: body.phone } : {}),
              ...(body.street !== undefined ? { street: body.street } : {}),
              ...(body.city !== undefined ? { city: body.city } : {}),
              ...(body.state !== undefined ? { state: body.state } : {}),
              ...(body.pincode !== undefined ? { pincode: body.pincode } : {}),
              ...(body.isDefault !== undefined ? { is_default: Boolean(body.isDefault) } : {}),
            }
          : body.isDefault
            ? { ...a, is_default: false }
            : a
      );
      const updated = state.addresses.find((a) => a.customer_addresses_id === addrId);
      return jsonResponse({ data: { address: updated } });
    }

    if (path.startsWith('/api/customer/addresses/') && method === 'DELETE') {
      const addrId = path.split('/')[4];
      state.addresses = state.addresses.filter((a) => a.customer_addresses_id !== addrId);
      return jsonResponse({ data: { removed: true } });
    }

    // Persistent Cart CRUD
    if (path === '/api/customer/cart' && method === 'GET') {
      return jsonResponse({ data: { items: state.cartItems, totals: {} } });
    }

    if (path === '/api/customer/cart/items' && method === 'POST') {
      const prod = state.products.find((p) => p.shopProductId === body.shopProductId);
      const newLine = {
        cartItemId: `ci-${state.cartItems.length + 1}`,
        shopProductId: body.shopProductId,
        masterProductId: prod?.masterProductId || 'mp-1',
        shopId: prod?.shopId || 'shop-1',
        shopName: prod?.shopName || 'Green Valley Mart',
        name: prod?.name || 'Organic Farm Milk',
        unit: prod?.unit || '1 L',
        quantity: Number(body.quantity || 1),
        unitPrice: prod?.price || 68,
        mrp: prod?.mrp || 72,
        availableStock: prod?.stock ?? 10,
      };
      const existing = state.cartItems.find((i) => i.shopProductId === body.shopProductId);
      if (existing) {
        existing.quantity += Number(body.quantity || 1);
      } else {
        state.cartItems = [...state.cartItems, newLine];
      }
      return jsonResponse({ data: { item: { cart_items_id: newLine.cartItemId, ...newLine } } }, 201);
    }

    if (path.startsWith('/api/customer/cart/items/') && method === 'PATCH') {
      const ciId = path.split('/')[5];
      state.cartItems = state.cartItems.map((i) =>
        i.cartItemId === ciId ? { ...i, quantity: Number(body.quantity) } : i
      );
      return jsonResponse({ data: { updated: true } });
    }

    if (path.startsWith('/api/customer/cart/items/') && method === 'DELETE') {
      const ciId = path.split('/')[5];
      state.cartItems = state.cartItems.filter((i) => i.cartItemId !== ciId);
      return jsonResponse({ data: { deleted: true } });
    }

    if (path === '/api/customer/cart' && method === 'DELETE') {
      state.cartItems = [];
      return jsonResponse({ data: { cleared: true } });
    }

    // Offers
    if (path === '/api/customer/offers/validate' && method === 'POST') {
      if (String(body.code).toUpperCase() === 'FRESH50') {
        return jsonResponse({
          data: {
            offer: { code: 'FRESH50', title: 'FreshCart Welcome Offer', discount_type: 'flat', discount_value: 50 },
            discountAmount: 50,
          },
        });
      }
      return jsonResponse({ error: { code: 'INVALID_OFFER', message: 'Coupon code is invalid or expired' } }, 400);
    }

    // Checkout
    if (path === '/api/customer/orders/checkout' && method === 'POST') {
      if (overrides.failCheckoutOnce) {
        overrides.failCheckoutOnce = false;
        return jsonResponse(
          { error: { code: 'INSUFFICIENT_BALANCE', message: 'Amount is not sufficient' } },
          422
        );
      }

      const createdOrder = {
        id: 'ord-uuid-new',
        order_code: 'ORD-202612-2055',
        shop_id: 'shop-1',
        status: 'placed',
        pincode: body.addressSnapshot?.pincode || '411001',
        created_at: '2026-12-18T10:15:00Z',
        subtotal: 544,
        discount_total: body.couponCode === 'FRESH50' ? 50 : 0,
        tax_amount: 23.52,
        delivery_fee: 0,
        total_amount: 494,
        invoice_number: 'INV-202612-2055',
        address_snapshot: {
          full_name: body.addressSnapshot?.fullName || 'Aarav Sharma',
          phone: body.addressSnapshot?.phone || '9876543210',
          street: body.addressSnapshot?.street || 'Flat 402, Baner Road',
          city: body.addressSnapshot?.city || 'Pune',
          pincode: body.addressSnapshot?.pincode || '411001',
        },
        shops: { shop_name: 'Green Valley Mart', gst_number: '27ABCDE1234F1Z5' },
        payments: [
          {
            payment_method: body.paymentMethod,
            upi_app: body.paymentDetails?.upiApp || null,
            upi_id_masked: body.paymentDetails?.upiId ? 'aar***@okaxis' : null,
            payment_status: 'successful',
          },
        ],
        delivery_assignments: [],
        order_items: state.cartItems.map((item, idx) => ({
          id: `oi-new-${idx + 1}`,
          shop_product_id: item.shopProductId,
          master_product_id: item.masterProductId,
          product_name_snapshot: item.name,
          unit_snapshot: item.unit,
          quantity: item.quantity,
          unit_price: item.unitPrice,
          mrp_snapshot: item.mrp,
        })),
        order_status_history: [],
      };
      state.orders = [createdOrder, ...state.orders];
      state.cartItems = [];
      return jsonResponse({ data: { orders: [createdOrder], paymentMethod: body.paymentMethod } }, 201);
    }

    // Orders list / detail / cancel / invoice / returns
    if (path === '/api/customer/orders' && method === 'GET') {
      const type = parsedUrl.searchParams.get('type');
      const q = (parsedUrl.searchParams.get('q') || '').toLowerCase();
      let list = [...state.orders];
      if (type === 'past') {
        list = list.filter((o) => ['delivered', 'cancelled', 'rejected'].includes(o.status));
      } else if (type === 'active') {
        list = list.filter((o) => !['delivered', 'cancelled', 'rejected'].includes(o.status));
      }
      if (q) {
        list = list.filter((o) => o.order_code.toLowerCase().includes(q) || o.shops?.shop_name?.toLowerCase().includes(q));
      }
      return jsonResponse({ data: { orders: list } });
    }

    if (path.endsWith('/invoice') && method === 'GET') {
      const id = path.split('/')[4];
      const found = state.orders.find((o) => o.id === id || o.order_code === id) || state.orders[0];
      return jsonResponse({
        data: {
          invoice: {
            invoiceNumber: found.invoice_number,
            orderCode: found.order_code,
            orderDate: found.created_at,
            shop: {
              name: found.shops?.shop_name,
              gstNumber: found.shops?.gst_number,
              address: 'Baner Road, Pune',
              phone: '9876543210',
            },
            shippingAddress: found.address_snapshot,
            items: found.order_items,
            subtotal: found.subtotal,
            discountTotal: found.discount_total,
            taxAmount: found.tax_amount,
            deliveryFee: found.delivery_fee,
            totalAmount: found.total_amount,
            payment: (found.payments || [])[0] || null,
          },
        },
      });
    }

    if (path.endsWith('/cancel') && method === 'POST') {
      const id = path.split('/')[4];
      state.orders = state.orders.map((o) =>
        o.id === id || o.order_code === id ? { ...o, status: 'cancelled' } : o
      );
      const updated = state.orders.find((o) => o.id === id || o.order_code === id);
      return jsonResponse({ data: { order: updated } });
    }

    if (path.endsWith('/returns') && method === 'POST') {
      const id = path.split('/')[4];
      const nextStatus = body.requestType === 'return' ? 'return_requested' : 'replace_requested';
      state.orders = state.orders.map((o) =>
        o.id === id || o.order_code === id ? { ...o, status: nextStatus } : o
      );
      return jsonResponse({
        data: {
          ticket: {
            id: 'ret-1',
            order_id: id,
            request_type: body.requestType,
            status: 'requested',
            reason: body.reason,
            note: body.note || '',
          },
        },
      }, 201);
    }

    if (path.startsWith('/api/customer/orders/') && method === 'GET') {
      const id = path.split('/')[4];
      const found = state.orders.find((o) => o.id === id || o.order_code === id);
      return jsonResponse({ data: { order: found } });
    }

    if (path === '/api/customer/ratings' && method === 'POST') {
      return jsonResponse({
        data: {
          rating: {
            id: 'rat-new',
            order_id: body.orderId,
            master_product_id: body.masterProductId,
            rating: body.rating,
            comment: body.comment,
          },
        },
      }, 201);
    }

    return jsonResponse({ data: {} });
  });

  return { fetchMock, calls, state };
}

afterEach(() => {
  clearAccessToken('customer');
});

describe('Module 5 Customer API Integration', () => {
  it('hydrates customer addresses and supports create, edit, and delete on /profile', async () => {
    seedAuthenticatedCustomerSession();
    const { calls } = createMockCustomerFetch();
    const user = userEvent.setup();

    renderCustomerRoute('/profile');

    await waitFor(() => {
      expect(screen.getByText(/Flat 402, Baner Road/i)).toBeInTheDocument();
    });

    await user.type(screen.getByLabelText(/Address Label/i), 'Office');
    await user.type(screen.getByLabelText(/House \/ Street Address/i), 'Tower B, Hinjewadi Phase 2');
    await user.type(screen.getByLabelText(/^City/i), 'Pune');
    await user.type(screen.getByLabelText(/^State/i), 'Maharashtra');
    await user.type(screen.getByLabelText(/^Pincode/i), '411057');

    await user.click(screen.getByRole('button', { name: /Add Address/i }));

    await waitFor(() => {
      expect(
        calls.some(
          (c) =>
            c.method === 'POST' &&
            c.path === '/api/customer/addresses' &&
            c.body.label === 'Office' &&
            c.body.pincode === '411057'
        )
      ).toBe(true);
    });

    await waitFor(() => {
      expect(screen.getByText(/Tower B, Hinjewadi Phase 2/i)).toBeInTheDocument();
    });

    const editButtons = screen.getAllByRole('button', { name: /^Edit$/i });
    await user.click(editButtons[1]);
    const editStreetInput = screen.getByDisplayValue('Tower B, Hinjewadi Phase 2');
    await user.clear(editStreetInput);
    await user.type(editStreetInput, 'Building 5, Hinjewadi Phase 2');
    const dialog = screen.getByRole('dialog');
    await user.click(within(dialog).getByRole('button', { name: /Save Address/i }));

    await waitFor(() => {
      expect(
        calls.some(
          (c) =>
            c.method === 'PATCH' &&
            c.path === '/api/customer/addresses/addr-2' &&
            c.body.street === 'Building 5, Hinjewadi Phase 2'
        )
      ).toBe(true);
    });

    const removeButtons = screen.getAllByRole('button', { name: /^Remove$/i });
    await user.click(removeButtons[1]);
    await user.click(within(screen.getByRole('dialog')).getByRole('button', { name: /^Remove$/i }));
    await waitFor(() => {
      expect(
        calls.some((c) => c.method === 'DELETE' && c.path === '/api/customer/addresses/addr-2')
      ).toBe(true);
    });
  });

  it('persists cart item additions, quantity updates, and out-of-stock notifications from /products', async () => {
    seedAuthenticatedCustomerSession();
    const { calls } = createMockCustomerFetch();
    const user = userEvent.setup();

    renderCustomerRoute('/products');

    await waitFor(() => {
      expect(screen.getByText('Organic Farm Milk')).toBeInTheDocument();
    });

    const addButtons = screen.getAllByRole('button', { name: /^Add$/i });
    await user.click(addButtons[0]);

    await waitFor(() => {
      expect(
        calls.some(
          (c) =>
            c.method === 'POST' &&
            c.path === '/api/customer/cart/items' &&
            c.body.shopProductId === 'sp-1'
        )
      ).toBe(true);
    });

    const incBtn = await screen.findByRole('button', { name: /Increase Organic Farm Milk quantity/i });
    await user.click(incBtn);

    await waitFor(() => {
      expect(
        calls.some(
          (c) =>
            c.method === 'PATCH' &&
            c.path.startsWith('/api/customer/cart/items/') &&
            c.body.quantity === 2
        )
      ).toBe(true);
    });

    const notifyBtn = screen.getByRole('button', { name: /Notify Me/i });
    await user.click(notifyBtn);

    await waitFor(() => {
      expect(
        calls.some(
          (c) =>
            c.method === 'POST' &&
            c.path === '/api/customer/products/sp-2/notify' &&
            c.body.pincode === '411001'
        )
      ).toBe(true);
    });
  });

  it('validates promo coupons, surfaces checkout payment failures cleanly, and completes UPI checkout on /checkout', async () => {
    seedAuthenticatedCustomerSession();
    const { calls } = createMockCustomerFetch({
      failCheckoutOnce: true,
      initialCartItems: [
        {
          cartItemId: 'ci-1',
          shopProductId: 'sp-1',
          masterProductId: 'mp-1',
          shopId: 'shop-1',
          shopName: 'Green Valley Mart',
          name: 'Organic Farm Milk',
          unit: '1 L',
          quantity: 8,
          unitPrice: 68,
          mrp: 72,
          availableStock: 15,
        },
      ],
    });
    const user = userEvent.setup();

    renderCustomerRoute('/checkout');

    await waitFor(() => {
      expect(screen.getByText('Green Valley Mart')).toBeInTheDocument();
    });

    await user.type(screen.getByLabelText(/Promo \/ Coupon Code/i), 'FRESH50');
    await user.click(screen.getByRole('button', { name: /Apply Coupon/i }));

    await waitFor(() => {
      expect(screen.getByText(/FRESH50 applied/i)).toBeInTheDocument();
    });

    await user.selectOptions(screen.getByLabelText(/Payment Method/i), 'UPI');
    await user.type(screen.getByLabelText(/UPI ID/i), 'aarav@okaxis');

    // First attempt fails with 422 Amount is not sufficient
    await user.click(screen.getByRole('button', { name: /Place Order/i }));
    await waitFor(() => {
      expect(screen.getByText(/Amount is not sufficient/i)).toBeInTheDocument();
    });

    // Retry succeeds and redirects to order confirmation
    await user.click(screen.getByRole('button', { name: /Place Order/i }));
    await waitFor(() => {
      expect(
        calls.some(
          (c) =>
            c.method === 'POST' &&
            c.path === '/api/customer/orders/checkout' &&
            c.body.paymentMethod === 'UPI' &&
            c.body.couponCode === 'FRESH50'
        )
      ).toBe(true);
    });

    await waitFor(() => {
      expect(screen.getByText(/Order ORD-202612-2055 Placed Successfully/i)).toBeInTheDocument();
    });
  });

  it('supports filtering orders on /orders and cancel + invoice modal on /orders/:orderId', async () => {
    seedAuthenticatedCustomerSession();
    const { calls } = createMockCustomerFetch();
    const user = userEvent.setup();

    renderCustomerRoute('/orders');

    await waitFor(() => {
      expect(screen.getByText('ORD-202612-1001')).toBeInTheDocument();
      expect(screen.getByText('ORD-202612-0998')).toBeInTheDocument();
    });

    await user.selectOptions(screen.getByLabelText(/Order Filter/i), 'past');
    await waitFor(() => {
      expect(
        calls.some((c) => c.method === 'GET' && c.path === '/api/customer/orders' && c.query.includes('type=past'))
      ).toBe(true);
    });
  });

  it('supports order cancel & tax invoice download, plus delivered return & product rating on /orders/:id', async () => {
    seedAuthenticatedCustomerSession();
    const { calls } = createMockCustomerFetch();
    const user = userEvent.setup();

    const { unmount } = renderCustomerRoute('/orders/ORD-202612-1001');

    await waitFor(() => {
      expect(screen.getByRole('button', { name: /Download Invoice/i })).toBeInTheDocument();
      expect(screen.getByRole('button', { name: /Cancel Order/i })).toBeInTheDocument();
      expect(screen.queryByRole('button', { name: /Simulate Next Status/i })).not.toBeInTheDocument();
    });

    await user.click(screen.getByRole('button', { name: /Download Invoice/i }));
    await waitFor(() => {
      expect(screen.getByText(/Tax Invoice INV-202612-1001/i)).toBeInTheDocument();
      const modal = screen.getByRole('dialog');
      expect(within(modal).getAllByText('₹136.00').length).toBeGreaterThanOrEqual(2);
      expect(within(modal).getByText('₹6.48')).toBeInTheDocument();
      expect(within(modal).getByText('₹25.00')).toBeInTheDocument();
      expect(within(modal).getByText('₹161.00')).toBeInTheDocument();
    });
    await user.click(within(screen.getByRole('dialog')).getByRole('button', { name: /^Close$/i }));

    await user.click(screen.getByRole('button', { name: /Cancel Order/i }));
    await user.click(within(screen.getByRole('dialog')).getByRole('button', { name: /Confirm Cancel/i }));

    await waitFor(() => {
      expect(
        calls.some((c) => c.method === 'POST' && c.path.endsWith('/cancel'))
      ).toBe(true);
    });

    unmount();

    // Now test delivered order: return request + product rating
    renderCustomerRoute('/orders/ORD-202612-0998');

    await waitFor(() => {
      expect(screen.getByRole('button', { name: /Request Return/i })).toBeInTheDocument();
      expect(screen.getByRole('button', { name: /Rate Product/i })).toBeInTheDocument();
    });

    await user.click(screen.getByRole('button', { name: /Request Return/i }));
    await user.click(within(screen.getByRole('dialog')).getByRole('button', { name: /Submit Return Request/i }));
    await waitFor(() => {
      expect(
        calls.some(
          (c) =>
            c.method === 'POST' &&
            c.path.endsWith('/returns') &&
            c.body.requestType === 'return'
        )
      ).toBe(true);
    });

    await user.click(screen.getByRole('button', { name: /Rate Product/i }));
    const ratingModal = screen.getByRole('dialog');
    await user.type(within(ratingModal).getByLabelText(/Review Comment/i), 'Super creamy quality');
    await user.click(within(ratingModal).getByRole('button', { name: /Submit Rating/i }));

    await waitFor(() => {
      expect(
        calls.some(
          (c) =>
            c.method === 'POST' &&
            c.path === '/api/customer/ratings' &&
            c.body.masterProductId === 'mp-1' &&
            c.body.orderId === 'ord-uuid-2'
        )
      ).toBe(true);
    });
  });
});
