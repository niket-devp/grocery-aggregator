import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { PassThrough } from 'node:stream';
import { createApp } from '../src/app.js';

function invokeApp(app, method, path) {
  return new Promise((resolve, reject) => {
    const reqSocket = new PassThrough();
    const resSocket = new PassThrough();
    const chunks = [];
    resSocket.on('data', (chunk) => chunks.push(chunk));

    const req = new http.IncomingMessage(reqSocket);
    req.method = method;
    req.url = path;
    req.headers = { host: 'localhost' };

    const res = new http.ServerResponse(req);
    res.assignSocket(resSocket);

    res.on('finish', () => {
      const raw = Buffer.concat(chunks).toString('utf8');
      const bodyStart = raw.indexOf('\r\n\r\n');
      const jsonText = bodyStart >= 0 ? raw.slice(bodyStart + 4) : raw;
      try {
        resolve({ status: res.statusCode, body: JSON.parse(jsonText) });
      } catch (err) {
        reject(err);
      }
    });

    app.handle(req, res);
    reqSocket.end();
  });
}

describe('FreshCart Express API Server', () => {
  const app = createApp();

  it('GET /api/health returns service status cleanly before Supabase .env is configured', async () => {
    const { status, body } = await invokeApp(app, 'GET', '/api/health');
    assert.equal(status, 200);
    assert.equal(body.ok, true);
    assert.equal(body.service, 'freshcart-api');
    assert.equal(body.supabaseConfigured, false);
  });

  it('GET /api/customer/products returns 503 guidance when Supabase is not configured', async () => {
    const { status, body } = await invokeApp(app, 'GET', '/api/customer/products?pincode=411001');
    assert.equal(status, 503);
    assert.match(body.error, /Supabase is not configured/i);
  });

  it('GET /api/customer/addresses blocks unauthenticated callers with 401', async () => {
    const { status, body } = await invokeApp(app, 'GET', '/api/customer/addresses');
    assert.equal(status, 401);
    assert.match(body.error, /Missing Authorization Bearer token/i);
  });

  it('returns 404 JSON for unknown routes', async () => {
    const { status, body } = await invokeApp(app, 'GET', '/api/unknown-endpoint');
    assert.equal(status, 404);
    assert.match(body.error, /not found/i);
  });
});
