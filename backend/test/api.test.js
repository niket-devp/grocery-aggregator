import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { PassThrough } from 'node:stream';
import { createApp } from '../src/app.js';
import { calculateTotalsFromLines } from '../src/services/customer.service.js';
import { setShopkeeperStatus } from '../src/services/admin.service.js';
import { acceptOrder, rejectOrder, updateShopOrderStatus } from '../src/services/shopkeeper.service.js';
import {
  confirmDelivery,
  confirmPickup,
  respondToRequest,
} from '../src/services/delivery.service.js';
import {
  cancelCustomerOrderWithRestock,
  rejectShopOrderWithRestock,
  releaseReservedStockOnPickup,
  reserveOrderStock,
} from '../src/repositories/order.repository.js';
import { deleteNotification } from '../src/repositories/finance.repository.js';
import { validateChangePassword, validateLogin, validateSignup } from '../src/validators/auth.validator.js';
import {
  validateAdminDeliveryPartnerPayload,
  validateAdminShopkeeperPayload,
  validateMarginPayload,
} from '../src/validators/admin.validator.js';
import {
  validateUploadDeletePayload,
  validateUploadPayload,
} from '../src/validators/upload.validator.js';

function invokeApp(app, { method = 'GET', url = '/', headers = {}, body = null } = {}) {
  return new Promise((resolve, reject) => {
    const reqSocket = new PassThrough();
    const resSocket = new PassThrough();
    const chunks = [];

    resSocket.on('data', (chunk) => chunks.push(Buffer.from(chunk)));

    const req = new http.IncomingMessage(reqSocket);
    req.method = method;
    req.url = url;
    req.headers = { host: '127.0.0.1', ...headers };

    if (body !== null && body !== undefined) {
      const payload = typeof body === 'string' ? body : JSON.stringify(body);
      req.headers['content-type'] = req.headers['content-type'] || 'application/json';
      req.headers['content-length'] = String(Buffer.byteLength(payload));
      req.push(payload);
    }
    req.push(null);

    const res = new http.ServerResponse(req);
    res.assignSocket(resSocket);

    res.on('finish', () => {
      const raw = Buffer.concat(chunks).toString('utf8');
      const headerEnd = raw.indexOf('\r\n\r\n');
      const rawBody = headerEnd >= 0 ? raw.slice(headerEnd + 4) : raw;
      let json = null;
      try {
        json = JSON.parse(rawBody);
      } catch {
        json = null;
      }
      resolve({ status: res.statusCode, body: json, rawBody });
    });

    res.on('error', reject);
    app.handle(req, res, reject);
  });
}

test('GET /api/health returns standardized response when Supabase env vars are unset', async () => {
  const prevUrl = process.env.SUPABASE_URL;
  const prevAnon = process.env.SUPABASE_ANON_KEY;
  const prevService = process.env.SUPABASE_SERVICE_ROLE_KEY;
  delete process.env.SUPABASE_URL;
  delete process.env.SUPABASE_ANON_KEY;
  delete process.env.SUPABASE_SERVICE_ROLE_KEY;

  try {
    const app = createApp();
    const res = await invokeApp(app, { url: '/api/health' });
    assert.equal(res.status, 200);
    assert.equal(res.body.success, true);
    assert.equal(res.body.data.service, 'freshcart-api');
    assert.equal(res.body.data.supabaseConfigured, false);
    assert.equal(res.body.data.databaseConnected, false);
  } finally {
    if (prevUrl !== undefined) process.env.SUPABASE_URL = prevUrl;
    if (prevAnon !== undefined) process.env.SUPABASE_ANON_KEY = prevAnon;
    if (prevService !== undefined) process.env.SUPABASE_SERVICE_ROLE_KEY = prevService;
  }
});

test('Protected role endpoints enforce Bearer token auth (401)', async () => {
  const app = createApp();
  const protectedEndpoints = [
    '/api/auth/profile',
    '/api/auth/notifications/notification-1',
    '/api/customer/addresses',
    '/api/admin/shopkeepers',
    '/api/shopkeeper/orders',
    '/api/delivery/assignments',
    '/api/uploads',
  ];

  for (const endpoint of protectedEndpoints) {
    const method =
      endpoint === '/api/uploads'
        ? 'POST'
        : endpoint.startsWith('/api/auth/notifications/')
          ? 'DELETE'
          : 'GET';
    const res = await invokeApp(app, { method, url: endpoint });
    assert.equal(res.status, 401, `Expected 401 for ${endpoint}`);
    assert.equal(res.body.success, false);
    assert.equal(res.body.error.code, 'UNAUTHORIZED');
  }
});

test('Request validation rejects malformed signup and pincode queries (400)', async () => {
  const prevUrl = process.env.SUPABASE_URL;
  const prevAnon = process.env.SUPABASE_ANON_KEY;
  const prevService = process.env.SUPABASE_SERVICE_ROLE_KEY;
  process.env.SUPABASE_URL = 'https://unit-test-project.supabase.co';
  process.env.SUPABASE_ANON_KEY = 'unit-test-anon-key';
  process.env.SUPABASE_SERVICE_ROLE_KEY = 'unit-test-service-key';

  try {
    const app = createApp();

    const badSignup = await invokeApp(app, {
      method: 'POST',
      url: '/api/auth/signup',
      body: { firstName: 'Aarav', lastName: 'Shah', username: 'ab', email: 'invalid' },
    });
    assert.equal(badSignup.status, 400);
    assert.equal(badSignup.body.success, false);
    assert.equal(badSignup.body.error.code, 'VALIDATION_ERROR');

    const badPincode = await invokeApp(app, {
      method: 'GET',
      url: '/api/customer/products?pincode=123',
    });
    assert.equal(badPincode.status, 400);
    assert.equal(badPincode.body.success, false);
    assert.equal(badPincode.body.error.code, 'VALIDATION_ERROR');
  } finally {
    if (prevUrl === undefined) delete process.env.SUPABASE_URL;
    else process.env.SUPABASE_URL = prevUrl;
    if (prevAnon === undefined) delete process.env.SUPABASE_ANON_KEY;
    else process.env.SUPABASE_ANON_KEY = prevAnon;
    if (prevService === undefined) delete process.env.SUPABASE_SERVICE_ROLE_KEY;
    else process.env.SUPABASE_SERVICE_ROLE_KEY = prevService;
  }
});

test('Unknown API routes return standardized 404 envelope', async () => {
  const app = createApp();
  const res = await invokeApp(app, { url: '/api/unknown-route' });
  assert.equal(res.status, 404);
  assert.equal(res.body.success, false);
  assert.equal(res.body.error.code, 'ROUTE_NOT_FOUND');
});

test('deleteNotification scopes database deletion to the recipient user', async () => {
  const operations = [];
  const query = {
    delete() {
      operations.push(['delete']);
      return this;
    },
    eq(column, value) {
      operations.push(['eq', column, value]);
      return this;
    },
    select(columns) {
      operations.push(['select', columns]);
      return this;
    },
    single() {
      operations.push(['single']);
      return Promise.resolve({ data: { id: 'notification-1' }, error: null });
    },
  };
  const supabase = {
    from(table) {
      operations.push(['from', table]);
      return query;
    },
  };

  const deleted = await deleteNotification(supabase, 'notification-1', 'user-1');

  assert.deepEqual(deleted, { id: 'notification-1' });
  assert.deepEqual(operations, [
    ['from', 'notifications'],
    ['delete'],
    ['eq', 'id', 'notification-1'],
    ['eq', 'recipient_user_id', 'user-1'],
    ['select', 'id'],
    ['single'],
  ]);
});

test('Cart totals calculation and upload payload validator enforce business rules', () => {
  const totals = calculateTotalsFromLines([
    { quantity: 2, unitPrice: 120, mrp: 150 },
    { quantity: 1, unitPrice: 60, mrp: 60 },
  ]);
  assert.equal(totals.itemCount, 3);
  assert.equal(totals.subtotal, 300);
  assert.equal(totals.discount, 60);
  assert.equal(totals.taxAmount, 15);
  assert.equal(totals.deliveryFee, 25);
  assert.equal(totals.total, 340);

  assert.match(
    validateUploadPayload({ fileName: 'pic.jpg', contentType: 'text/plain', base64Data: 'abc' }),
    /contentType must be one of/
  );
  assert.equal(
    validateUploadPayload({
      folder: 'products',
      fileName: 'pic.png',
      contentType: 'image/png',
      base64Data: Buffer.from('hello').toString('base64'),
    }),
    null
  );
  assert.match(validateUploadDeletePayload({}), /path is required/);

  assert.match(
    validateChangePassword({ newPassword: 'newpassword123' }),
    /Current password is required/
  );
  assert.equal(
    validateChangePassword({ currentPassword: 'oldpass123', newPassword: 'newpassword123' }),
    null
  );

  assert.equal(
    validateSignup({
      fullname: 'niket',
      firstName: 'niket',
      lastName: '',
      username: 'niket',
      email: 'niket@example.com',
      phone: '9876543210',
      password: 'Password@123',
      confirmPassword: 'Password@123',
    }),
    null
  );
  assert.match(
    validateSignup({
      fullname: 'niket',
      username: 'niket @bad',
      email: 'niket@example.com',
      phone: '9876543210',
      password: 'Password@123',
    }),
    /Username cannot contain spaces or @/
  );

  assert.match(
    validateAdminShopkeeperPayload({ shopName: 'Mart' }, false),
    /ownerName are required/
  );
  assert.equal(
    validateAdminShopkeeperPayload(
      {
        shopName: 'Fresh Mart',
        ownerName: 'Ramesh Patel',
        email: 'ramesh@mart.in',
        phone: '9876543210',
        address: 'Baner Road',
        city: 'Pune',
        pincode: '411001',
      },
      false
    ),
    null
  );
  assert.match(
    validateAdminDeliveryPartnerPayload({ name: 'Rohan', email: 'bad' }, false),
    /valid delivery partner email/
  );
  assert.match(
    validateMarginPayload({ platformPercent: 20, shopkeeperPercent: 70, deliveryPercent: 20 }),
    /must total 100%/
  );
  assert.match(
    validateLogin({ identifier: 'kiran@mart.in', password: 'password123', portal: 'shopkeeper' }),
    /generated username/i
  );
  assert.equal(
    validateLogin({ identifier: 'shop_kiran_1234', password: 'password123', portal: 'shopkeeper' }),
    null
  );
});

test('setShopkeeperStatus overrides existing requested user without creating a new user and issues credential/status notifications', async () => {
  const userRow = {
    user_id: 'user-req-1',
    username: 'kiran_cust',
    fullname: 'Kiran Owner',
    email: 'kiran@mart.in',
    phone: '9876543210',
    address: 'MG Road',
    pincode: '411001',
    role: 'customer',
    is_active: true,
  };
  const shopRow = {
    shop_id: 'shop-req-9876',
    user_id: 'user-req-1',
    shop_name: 'Kiran Mart',
    owner_name: 'Kiran Owner',
    address: 'MG Road',
    pincode: '411001',
    status: 'pending',
  };
  const notifications = [];
  let createUserCalls = 0;
  let authUpdateCalls = 0;

  const mockSupabase = {
    auth: {
      admin: {
        createUser: async () => {
          createUserCalls += 1;
          return { data: null, error: null };
        },
        getUserById: async (uid) => ({
          data: { user: { id: uid, user_metadata: { fullname: userRow.fullname } } },
          error: null,
        }),
        updateUserById: async (uid, updates) => {
          authUpdateCalls += 1;
          userRow.authUpdatedWith = updates;
          return { data: { user: { id: uid } }, error: null };
        },
      },
    },
    from(table) {
      let filterEq = {};
      let pendingUpdate = null;
      let pendingInsert = null;
      const exec = async () => {
        if (table === 'shops') {
          if (pendingUpdate) {
            Object.assign(shopRow, pendingUpdate);
            return { data: { ...shopRow }, error: null };
          }
          return { data: { ...shopRow }, error: null };
        }
        if (table === 'users') {
          if (pendingUpdate) {
            Object.assign(userRow, pendingUpdate);
            return { data: { ...userRow }, error: null };
          }
          if (filterEq.username && filterEq.username !== userRow.username) {
            return { data: null, error: null };
          }
          return { data: { ...userRow }, error: null };
        }
        if (table === 'notifications' && pendingInsert) {
          const inserted = { id: `notif-${notifications.length + 1}`, ...pendingInsert };
          notifications.push(inserted);
          return { data: inserted, error: null };
        }
        return { data: null, error: null };
      };

      const chain = {
        select: () => chain,
        eq: (k, v) => {
          filterEq[k] = v;
          return chain;
        },
        update: (vals) => {
          pendingUpdate = vals;
          return chain;
        },
        insert: (vals) => {
          pendingInsert = vals;
          return chain;
        },
        single: exec,
        maybeSingle: exec,
      };
      return chain;
    },
  };

  const approvedShop = await setShopkeeperStatus(mockSupabase, 'admin-1', 'shop-req-9876', 'active');
  assert.equal(approvedShop.status, 'active');
  assert.equal(createUserCalls, 0);
  assert.equal(authUpdateCalls, 1);
  assert.equal(userRow.role, 'shopkeeper');
  assert.match(userRow.username, /^shop_kiranowner_/);
  assert.equal(notifications.length, 1);
  assert.equal(notifications[0].type, 'shopkeeper_credentials');
  assert.equal(notifications[0].recipient_user_id, 'user-req-1');
  assert.equal(notifications[0].metadata.username, userRow.username);
  assert.match(notifications[0].metadata.temporaryPassword, /^Fresh@/);
  assert.equal(userRow.authUpdatedWith.password, notifications[0].metadata.temporaryPassword);

  const deactivatedShop = await setShopkeeperStatus(mockSupabase, 'admin-1', 'shop-req-9876', 'inactive');
  assert.equal(deactivatedShop.status, 'inactive');
  assert.equal(createUserCalls, 0);
  assert.equal(notifications.length, 2);
  assert.equal(notifications[1].type, 'shop_status_update');
  assert.equal(notifications[1].metadata.status, 'inactive');
  assert.equal(notifications[1].metadata.previous_status, 'active');
});

test('releaseReservedStockOnPickup drops reserved_stock once on picked_up and cancelCustomerOrderWithRestock moves reserved back to stock', async () => {
  function createInventoryMock() {
    const state = {
      shopProduct: { shop_products_id: 'sp-1', stock: 8, reserved_stock: 2 },
      order: { id: 'ord-1', customer_id: 'cust-1', status: 'accepted' },
      shopOrder: {
        id: 'so-1',
        order_id: 'ord-1',
        shop_id: 'shop-1',
        status: 'packed',
        stock_deducted: true,
        reserved_released: false,
      },
      orderItem: {
        id: 'oi-1',
        order_id: 'ord-1',
        shop_order_id: 'so-1',
        shop_product_id: 'sp-1',
        quantity: 2,
        stock_deducted: true,
      },
      assignment: {
        id: 'da-1',
        order_id: 'ord-1',
        assignment_status: 'assigned',
      },
    };

    const supabase = {
      rpc: async (fnName) => ({
        data: null,
        error: { code: 'PGRST202', message: `Could not find the function ${fnName}` },
      }),
      from(table) {
        let pendingUpdate = null;
        let isMany = false;
        const exec = async () => {
          if (table === 'shop_orders') {
            if (pendingUpdate) {
              Object.assign(state.shopOrder, pendingUpdate);
              return { data: isMany ? [{ ...state.shopOrder }] : { ...state.shopOrder }, error: null };
            }
            return { data: isMany ? [{ ...state.shopOrder }] : { ...state.shopOrder }, error: null };
          }
          if (table === 'orders') {
            if (pendingUpdate) Object.assign(state.order, pendingUpdate);
            return {
              data: {
                ...state.order,
                shop_orders: [{ ...state.shopOrder }],
                order_items: [{ ...state.orderItem }],
              },
              error: null,
            };
          }
          if (table === 'order_items') {
            if (pendingUpdate) {
              Object.assign(state.orderItem, pendingUpdate);
              return { data: { ...state.orderItem }, error: null };
            }
            return { data: [{ ...state.orderItem }], error: null };
          }
          if (table === 'shop_products') {
            if (pendingUpdate) Object.assign(state.shopProduct, pendingUpdate);
            return { data: { ...state.shopProduct }, error: null };
          }
          if (table === 'delivery_assignments') {
            if (pendingUpdate) Object.assign(state.assignment, pendingUpdate);
            return { data: [{ ...state.assignment }], error: null };
          }
          return { data: null, error: null };
        };

        const chain = {
          select: (_cols) => {
            isMany = table === 'order_items' || table === 'delivery_assignments';
            return chain;
          },
          eq: () => chain,
          in: () => chain,
          update: (vals) => {
            pendingUpdate = vals;
            return chain;
          },
          single: () => {
            isMany = false;
            return exec();
          },
          then: (resolve, reject) => exec().then(resolve, reject),
        };
        return chain;
      },
    };
    return { state, supabase };
  }

  // Scenario A: Pickup removes stock from reserved_stock without returning it to permanent stock,
  // and subsequent out_for_delivery transition is idempotent.
  const pickupMock = createInventoryMock();
  await releaseReservedStockOnPickup(pickupMock.supabase, 'so-1', 'picked_up');
  assert.equal(pickupMock.state.shopProduct.stock, 8);
  assert.equal(pickupMock.state.shopProduct.reserved_stock, 0);
  assert.equal(pickupMock.state.shopOrder.status, 'picked_up');
  assert.equal(pickupMock.state.shopOrder.reserved_released, true);

  await releaseReservedStockOnPickup(pickupMock.supabase, 'so-1', 'out_for_delivery');
  assert.equal(pickupMock.state.shopProduct.stock, 8);
  assert.equal(pickupMock.state.shopProduct.reserved_stock, 0);

  // Scenario B: Customer cancels accepted order -> reserved_stock moves back to permanent stock.
  const cancelMock = createInventoryMock();
  cancelMock.state.shopOrder.status = 'accepted';
  cancelMock.state.order.status = 'accepted';
  await cancelCustomerOrderWithRestock(cancelMock.supabase, 'ord-1', 'cust-1', 'Changed mind');
  assert.equal(cancelMock.state.shopProduct.stock, 10);
  assert.equal(cancelMock.state.shopProduct.reserved_stock, 0);
  assert.equal(cancelMock.state.orderItem.stock_deducted, false);
  assert.equal(cancelMock.state.shopOrder.status, 'cancelled');
  assert.equal(cancelMock.state.order.status, 'cancelled');
  assert.equal(cancelMock.state.assignment.assignment_status, 'cancelled');
});

test('packed orders broadcast to all active riders, shopkeeper cannot confirm pickup, and reserved_stock releases on delivery pickup', async () => {
  const shopRow = {
    shop_id: 'shop-1',
    user_id: 'user-shop-1',
    shop_name: 'Fresh Mart',
    address: '12 Baner Road',
    pincode: '411001',
  };
  const shopProduct = { shop_products_id: 'sp-1', stock: 10, reserved_stock: 0 };
  const orderRow = {
    id: 'order-1',
    order_code: 'ORD-1001',
    shop_id: 'shop-1',
    status: 'placed',
    total_amount: 300,
    payments: [{ id: 'pay-1', payment_method: 'UPI' }],
  };
  const shopOrderRow = {
    id: 'so-1',
    order_id: 'order-1',
    shop_id: 'shop-1',
    status: 'placed',
    stock_deducted: false,
    reserved_released: false,
  };
  const orderItemRow = {
    id: 'oi-1',
    order_id: 'order-1',
    shop_order_id: 'so-1',
    shop_product_id: 'sp-1',
    quantity: 3,
    stock_deducted: false,
  };
  const deliveryPartners = [
    {
      id: 'dp-1',
      user_id: 'user-dp-1',
      name: 'Rider One',
      phone: '9876500001',
      city: 'Pune',
      pincode: '411001',
      status: 'active',
      availability: 'available',
      rating: 4.9,
    },
    {
      id: 'dp-2',
      user_id: 'user-dp-2',
      name: 'Rider Two',
      phone: '9876500002',
      city: 'Pune',
      pincode: '411007',
      status: 'active',
      availability: 'offline',
      rating: 4.5,
    },
    {
      id: 'dp-3',
      user_id: 'user-dp-3',
      name: 'Pending Rider',
      phone: '9876500003',
      city: 'Pune',
      pincode: '411001',
      status: 'pending',
      availability: 'offline',
      rating: 5.0,
    },
  ];
  const assignments = [];
  const notifications = [];

  const mockSupabase = {
    rpc: async (name) => {
      if (name === 'reserve_order_stock') {
        shopProduct.stock -= orderItemRow.quantity;
        shopProduct.reserved_stock += orderItemRow.quantity;
        orderItemRow.stock_deducted = true;
        shopOrderRow.stock_deducted = true;
        return { data: { ...orderRow }, error: null };
      }
      if (name === 'accept_shop_order') {
        shopOrderRow.status = 'accepted';
        orderRow.status = 'accepted';
        return { data: { ...shopOrderRow }, error: null };
      }
      return {
        data: null,
        error: { code: 'PGRST202', message: `Could not find the function ${name}` },
      };
    },
    from(table) {
      const filters = [];
      let pendingUpdate = null;
      let pendingInsert = null;
      let pendingUpsert = null;

      const matches = (row) =>
        filters.every(({ op, col, val }) => (op === 'eq' ? row[col] === val : row[col] !== val));

      const run = () => {
        if (table === 'shops') return { data: { ...shopRow }, error: null };
        if (table === 'shop_products') {
          if (pendingUpdate) Object.assign(shopProduct, pendingUpdate);
          return { data: [{ ...shopProduct }], single: { ...shopProduct }, error: null };
        }
        if (table === 'shop_orders') {
          if (pendingUpdate) Object.assign(shopOrderRow, pendingUpdate);
          return { data: [{ ...shopOrderRow }], single: { ...shopOrderRow }, error: null };
        }
        if (table === 'orders') {
          if (pendingUpdate) Object.assign(orderRow, pendingUpdate);
          return { data: [{ ...orderRow }], single: { ...orderRow }, error: null };
        }
        if (table === 'order_items') {
          const rows = [orderItemRow].filter(matches);
          return { data: rows.map((r) => ({ ...r })), error: null };
        }
        if (table === 'delivery_partners') {
          const rows = deliveryPartners.filter(matches);
          return { data: rows, single: rows[0] || null, error: null };
        }
        if (table === 'delivery_assignments') {
          if (pendingUpsert) {
            const inserted = [];
            for (const item of pendingUpsert) {
              const dup = assignments.find(
                (a) =>
                  a.order_id === item.order_id &&
                  a.delivery_partner_id === item.delivery_partner_id
              );
              if (!dup) {
                const row = { id: `asg-${assignments.length + 1}`, ...item };
                assignments.push(row);
                inserted.push(row);
              }
            }
            return { data: inserted, error: null };
          }
          if (pendingUpdate) {
            const matched = assignments.filter(matches);
            matched.forEach((row) => Object.assign(row, pendingUpdate));
            return { data: matched, single: matched[0] || null, error: null };
          }
          const rows = assignments.filter(matches).map((row) => ({
            ...row,
            orders: { ...orderRow },
          }));
          return { data: rows, single: rows[0] || null, error: null };
        }
        if (table === 'notifications') {
          if (pendingInsert) {
            const list = Array.isArray(pendingInsert) ? pendingInsert : [pendingInsert];
            const inserted = list.map((item) => {
              const row = { id: `notif-${notifications.length + 1}`, ...item };
              notifications.push(row);
              return row;
            });
            return { data: inserted, single: inserted[0] || null, error: null };
          }
          return { data: [...notifications], error: null };
        }
        return { data: null, error: null };
      };

      const chain = {
        select: () => chain,
        eq: (col, val) => {
          filters.push({ op: 'eq', col, val });
          return chain;
        },
        neq: (col, val) => {
          filters.push({ op: 'neq', col, val });
          return chain;
        },
        order: () => chain,
        update: (vals) => {
          pendingUpdate = vals;
          return chain;
        },
        insert: (vals) => {
          pendingInsert = vals;
          return chain;
        },
        upsert: (vals) => {
          pendingUpsert = vals;
          return chain;
        },
        single: async () => {
          const res = run();
          return { data: res.single ?? (Array.isArray(res.data) ? res.data[0] : res.data), error: res.error };
        },
        maybeSingle: async () => {
          const res = run();
          return { data: res.single ?? (Array.isArray(res.data) ? res.data[0] || null : res.data), error: res.error };
        },
        then: (resolve, reject) => Promise.resolve(run()).then(resolve, reject),
      };
      return chain;
    },
  };

  // 1. Placing order reserves stock immediately (available decreases, reserved increases)
  await reserveOrderStock(mockSupabase, 'order-1');
  assert.equal(shopProduct.stock, 7);
  assert.equal(shopProduct.reserved_stock, 3);
  assert.equal(orderItemRow.stock_deducted, true);
  assert.equal(shopOrderRow.stock_deducted, true);

  // 2. Accepting order transitions status with NO stock change & does NOT broadcast to riders yet
  await acceptOrder(mockSupabase, 'user-shop-1', 'so-1');
  assert.equal(shopProduct.stock, 7);
  assert.equal(shopProduct.reserved_stock, 3);
  assert.equal(assignments.length, 0);
  assert.equal(notifications.length, 0);

  // 3. Packing keeps reserved_stock intact and broadcasts to ALL active delivery partners (not pending)
  await updateShopOrderStatus(mockSupabase, 'user-shop-1', 'so-1', 'packed');
  assert.equal(shopProduct.stock, 7);
  assert.equal(shopProduct.reserved_stock, 3);
  assert.equal(assignments.length, 2);
  assert.deepEqual(assignments.map((a) => a.delivery_partner_id), ['dp-1', 'dp-2']);
  assert.ok(assignments.every((a) => a.assignment_status === 'pending_acceptance'));
  assert.equal(notifications.length, 2);
  assert.deepEqual(notifications.map((n) => n.recipient_user_id), ['user-dp-1', 'user-dp-2']);

  // 4. Shopkeeper CANNOT confirm pickup
  await assert.rejects(
    () => updateShopOrderStatus(mockSupabase, 'user-shop-1', 'so-1', 'picked_up'),
    (err) => err.statusCode === 403 && err.code === 'PICKUP_CONFIRMATION_FORBIDDEN'
  );

  // 5. First delivery partner accepts; other pending assignment is cancelled
  const claimed = await respondToRequest(mockSupabase, 'user-dp-1', 'asg-1', 'accept');
  assert.equal(claimed.assignment_status, 'assigned');
  assert.equal(assignments[0].assignment_status, 'assigned');
  assert.equal(assignments[1].assignment_status, 'cancelled');

  // 6. Second delivery partner cannot accept once claimed
  await assert.rejects(
    () => respondToRequest(mockSupabase, 'user-dp-2', 'asg-2', 'accept'),
    (err) => err.statusCode === 409
  );

  // 7. Delivery partner confirms pickup -> releases reserved_stock once & syncs orders + shop_orders
  await confirmPickup(mockSupabase, 'user-dp-1', 'asg-1', 'Sealed bag');
  assert.equal(shopProduct.stock, 7);
  assert.equal(shopProduct.reserved_stock, 0);
  assert.equal(shopOrderRow.reserved_released, true);
  assert.equal(orderRow.status, 'out_for_delivery');
  assert.equal(shopOrderRow.status, 'out_for_delivery');

  // 8. Shopkeeper cannot move order back to packed after pickup
  await assert.rejects(
    () => updateShopOrderStatus(mockSupabase, 'user-shop-1', 'so-1', 'packed'),
    (err) => err.statusCode === 422 && err.code === 'INVALID_TRANSITION'
  );

  // 9. Delivery partner confirms delivery -> syncs both orders and shop_orders
  await confirmDelivery(mockSupabase, 'user-dp-1', 'asg-1', { deliveryProofNote: 'Handed over' });
  assert.equal(orderRow.status, 'delivered');
  assert.equal(shopOrderRow.status, 'delivered');
});

test('FreshCart rice stock lifecycle: reserve on place, keep on accept/pack, release on pickup, restore on cancel/reject, and validate full release', async () => {
  const riceProduct = { shop_products_id: 'sp-rice', stock: 100, reserved_stock: 0 };
  const shops = [{ shop_id: 'shop-1', user_id: 'user-shop-1' }];
  const orders = [
    { id: 'ord-a', customer_id: 'cust-a', shop_id: 'shop-1', status: 'placed' },
    { id: 'ord-b', customer_id: 'cust-b', shop_id: 'shop-1', status: 'placed' },
  ];
  const shopOrders = [
    { id: 'so-a', order_id: 'ord-a', shop_id: 'shop-1', status: 'placed', stock_deducted: false, reserved_released: false },
    { id: 'so-b', order_id: 'ord-b', shop_id: 'shop-1', status: 'placed', stock_deducted: false, reserved_released: false },
  ];
  const orderItems = [
    { id: 'oi-a', order_id: 'ord-a', shop_order_id: 'so-a', shop_product_id: 'sp-rice', product_name_snapshot: 'Rice', quantity: 10, stock_deducted: false },
    { id: 'oi-b', order_id: 'ord-b', shop_order_id: 'so-b', shop_product_id: 'sp-rice', product_name_snapshot: 'Rice', quantity: 15, stock_deducted: false },
  ];

  const supabase = {
    rpc: async (fnName) => ({
      data: null,
      error: { code: 'PGRST202', message: `Could not find the function ${fnName}` },
    }),
    from(table) {
      const filters = [];
      let pendingUpdate = null;
      const matches = (row) =>
        filters.every(({ op, col, val }) => {
          if (op === 'eq') return row[col] === val;
          if (op === 'in') return val.includes(row[col]);
          return row[col] !== val;
        });

      const run = () => {
        if (table === 'shops') {
          const rows = shops.filter(matches);
          return { data: rows, single: rows[0] || null, error: null };
        }
        if (table === 'shop_products') {
          const rows = [riceProduct].filter(matches);
          if (pendingUpdate) rows.forEach((r) => Object.assign(r, pendingUpdate));
          return { data: rows.map((r) => ({ ...r })), single: rows[0] ? { ...rows[0] } : null, error: null };
        }
        if (table === 'shop_orders') {
          const rows = shopOrders.filter(matches);
          if (pendingUpdate) rows.forEach((r) => Object.assign(r, pendingUpdate));
          return { data: rows.map((r) => ({ ...r })), single: rows[0] ? { ...rows[0] } : null, error: null };
        }
        if (table === 'orders') {
          const rows = orders.filter(matches);
          if (pendingUpdate) rows.forEach((r) => Object.assign(r, pendingUpdate));
          return {
            data: rows.map((r) => ({
              ...r,
              shop_orders: shopOrders.filter((so) => so.order_id === r.id).map((so) => ({ ...so })),
              order_items: orderItems.filter((oi) => oi.order_id === r.id).map((oi) => ({ ...oi })),
            })),
            single: rows[0]
              ? {
                  ...rows[0],
                  shop_orders: shopOrders.filter((so) => so.order_id === rows[0].id).map((so) => ({ ...so })),
                  order_items: orderItems.filter((oi) => oi.order_id === rows[0].id).map((oi) => ({ ...oi })),
                }
              : null,
            error: null,
          };
        }
        if (table === 'order_items') {
          const rows = orderItems.filter(matches);
          if (pendingUpdate) rows.forEach((r) => Object.assign(r, pendingUpdate));
          return { data: rows.map((r) => ({ ...r })), single: rows[0] ? { ...rows[0] } : null, error: null };
        }
        if (table === 'delivery_assignments') {
          return { data: [], single: null, error: null };
        }
        return { data: [], single: null, error: null };
      };

      const chain = {
        select: () => chain,
        eq: (col, val) => { filters.push({ op: 'eq', col, val }); return chain; },
        in: (col, val) => { filters.push({ op: 'in', col, val }); return chain; },
        neq: (col, val) => { filters.push({ op: 'neq', col, val }); return chain; },
        update: (vals) => { pendingUpdate = vals; return chain; },
        single: async () => {
          const res = run();
          return { data: res.single, error: res.error };
        },
        maybeSingle: async () => {
          const res = run();
          return { data: res.single || null, error: res.error };
        },
        then: (resolve, reject) => Promise.resolve(run()).then(resolve, reject),
      };
      return chain;
    },
  };

  // Step 1: Customer A places 10 kg order -> 90 available, 10 reserved, Physical = 100
  await reserveOrderStock(supabase, 'ord-a');
  assert.equal(riceProduct.stock, 90);
  assert.equal(riceProduct.reserved_stock, 10);
  assert.equal(riceProduct.stock + riceProduct.reserved_stock, 100);

  // Step 2: Customer B places 15 kg order -> 75 available, 25 reserved, Physical = 100
  await reserveOrderStock(supabase, 'ord-b');
  assert.equal(riceProduct.stock, 75);
  assert.equal(riceProduct.reserved_stock, 25);
  assert.equal(riceProduct.stock + riceProduct.reserved_stock, 100);

  // Step 3: Shopkeeper accepts both orders -> No change to stock or reserved_stock
  await acceptOrder(supabase, 'user-shop-1', 'so-a');
  await acceptOrder(supabase, 'user-shop-1', 'so-b');
  assert.equal(riceProduct.stock, 75);
  assert.equal(riceProduct.reserved_stock, 25);

  // Step 4: Rider picks up Order A (10 kg) -> 75 available, 15 reserved, Physical = 90
  await releaseReservedStockOnPickup(supabase, 'so-a', 'picked_up');
  assert.equal(riceProduct.stock, 75);
  assert.equal(riceProduct.reserved_stock, 15);
  assert.equal(riceProduct.stock + riceProduct.reserved_stock, 90);
  assert.equal(shopOrders[0].reserved_released, true);

  // Step 5: Order B (15 kg) rejected before pickup -> 90 available, 0 reserved, Physical = 90
  await rejectOrder(supabase, 'user-shop-1', 'so-b', 'Store closing early');
  assert.equal(riceProduct.stock, 90);
  assert.equal(riceProduct.reserved_stock, 0);
  assert.equal(shopOrders[1].status, 'rejected');
  assert.equal(shopOrders[1].stock_deducted, false);
  assert.equal(orderItems[1].stock_deducted, false);

  // Validation guard: insufficient reserved_stock prevents setting reserved_released = true
  shopOrders[1].status = 'packed';
  shopOrders[1].stock_deducted = true;
  shopOrders[1].reserved_released = false;
  orderItems[1].stock_deducted = true;
  riceProduct.reserved_stock = 5; // less than 15 required
  await assert.rejects(
    () => releaseReservedStockOnPickup(supabase, 'so-b', 'picked_up'),
    (err) => err.code === 'INSUFFICIENT_RESERVED_STOCK'
  );
  assert.equal(shopOrders[1].reserved_released, false);

  // Cancellation before pickup restores full reservation (15 kg) back to available stock
  riceProduct.stock = 75;
  riceProduct.reserved_stock = 15;
  orders[1].status = 'packed';
  await cancelCustomerOrderWithRestock(supabase, 'ord-b', 'cust-b', 'Cancelled before pickup');
  assert.equal(riceProduct.stock, 90);
  assert.equal(riceProduct.reserved_stock, 0);
  assert.equal(shopOrders[1].status, 'cancelled');
  assert.equal(orders[1].status, 'cancelled');

  // Direct rejectShopOrderWithRestock blocked once pickup already released stock
  await assert.rejects(
    () => rejectShopOrderWithRestock(supabase, 'so-a', 'Late reject'),
    (err) => err.code === 'INVALID_TRANSITION'
  );
});
