'use client';

const TOKEN_STORAGE_KEY = 'freshcart-api-tokens';

export const API_BASE_URL =
  (typeof process !== 'undefined' && process.env?.NEXT_PUBLIC_API_BASE_URL) || '';

export class ApiError extends Error {
  constructor(message, status = 500, code = 'API_ERROR', { isNetworkUnavailable = false } = {}) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
    this.isNetworkUnavailable = isNetworkUnavailable;
  }
}

function readTokenMap() {
  if (typeof window === 'undefined') return {};
  try {
    const raw = window.sessionStorage?.getItem(TOKEN_STORAGE_KEY);
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}

function writeTokenMap(map) {
  if (typeof window === 'undefined') return;
  try {
    window.sessionStorage?.setItem(TOKEN_STORAGE_KEY, JSON.stringify(map));
  } catch {
    // Ignore storage errors
  }
}

export function getAccessToken(role = 'customer') {
  const map = readTokenMap();
  return map[role] || '';
}

export function setAccessToken(role = 'customer', token = '') {
  const map = readTokenMap();
  if (token) {
    map[role] = token;
  } else {
    delete map[role];
  }
  writeTokenMap(map);
}

export function clearAccessToken(role = 'customer') {
  setAccessToken(role, '');
}

export async function apiRequest(
  path,
  { method = 'GET', body, token, role = 'customer', headers = {}, signal } = {}
) {
  const resolvedToken = token || getAccessToken(role);
  const url = `${API_BASE_URL}${path.startsWith('/') ? path : `/${path}`}`;

  const requestHeaders = {
    Accept: 'application/json',
    ...headers,
  };
  if (body !== undefined) {
    requestHeaders['Content-Type'] = 'application/json';
  }
  if (resolvedToken) {
    requestHeaders.Authorization = `Bearer ${resolvedToken}`;
  }

  let response;
  try {
    response = await fetch(url, {
      method,
      headers: requestHeaders,
      body: body !== undefined ? JSON.stringify(body) : undefined,
      signal,
    });
  } catch (err) {
    if (err?.name === 'AbortError') throw err;
    throw new ApiError('Backend API server is unreachable.', 0, 'NETWORK_UNAVAILABLE', {
      isNetworkUnavailable: true,
    });
  }

  const contentType = response.headers?.get?.('content-type') || '';
  if (!contentType.includes('application/json')) {
    if (response.status >= 500 || response.status === 404) {
      throw new ApiError('Backend API is offline or unavailable.', response.status, 'NETWORK_UNAVAILABLE', {
        isNetworkUnavailable: true,
      });
    }
    throw new ApiError('Unexpected non-JSON response from API.', response.status, 'INVALID_RESPONSE');
  }

  const payload = await response.json();
  if (!response.ok || payload?.success === false) {
    throw new ApiError(
      payload?.error?.message || payload?.message || `Request failed (${response.status})`,
      response.status,
      payload?.error?.code || 'API_ERROR'
    );
  }

  return payload;
}
