import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { PassThrough } from 'node:stream';
import { createApp } from '../src/app.js';
import { calculateTotalsFromLines } from '../src/services/customer.service.js';
import { validateChangePassword } from '../src/validators/auth.validator.js';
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
    '/api/customer/addresses',
    '/api/admin/shopkeepers',
    '/api/shopkeeper/orders',
    '/api/delivery/assignments',
    '/api/uploads',
  ];

  for (const endpoint of protectedEndpoints) {
    const method = endpoint === '/api/uploads' ? 'POST' : 'GET';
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
});
