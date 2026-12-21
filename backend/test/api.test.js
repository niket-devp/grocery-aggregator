import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { PassThrough } from 'node:stream';
import { createApp } from '../src/app.js';
import { calculateTotalsFromLines } from '../src/services/customer.service.js';
import { setShopkeeperStatus } from '../src/services/admin.service.js';
import {
  cancelCustomerOrderWithRestock,
  releaseReservedStockOnPickup,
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
