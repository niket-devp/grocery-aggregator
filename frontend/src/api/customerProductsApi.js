const API_BASE_URL =
  (typeof process !== 'undefined' && process.env?.NEXT_PUBLIC_API_BASE_URL) || '';

export function buildProductsQueryUrl({
  pincode,
  q = '',
  category = '',
  unit = '',
  sort = 'lowest_price',
  page = 1,
}) {
  const params = new URLSearchParams();
  params.set('pincode', pincode);
  params.set('sort', sort);
  if (q.trim()) params.set('q', q.trim());
  if (category) params.set('category', category);
  if (unit) params.set('unit', unit);
  if (page > 1) params.set('page', String(page));

  return `${API_BASE_URL}/api/customer/products?${params.toString()}`;
}

export async function fetchProductsByPincode(queryParams, signal) {
  const url = buildProductsQueryUrl(queryParams);

  const response = await fetch(url, {
    method: 'GET',
    headers: { Accept: 'application/json' },
    signal,
  });

  const contentType = response.headers?.get?.('content-type') || '';
  if (!response.ok || !contentType.includes('application/json')) {
    throw new Error('Unable to load products from the backend right now.');
  }

  const payload = await response.json();
  const list = payload?.data?.products ?? payload?.products ?? [];
  const meta = payload?.meta || {};

  return {
    url,
    products: Array.isArray(list) ? list : [],
    totalPages: meta.totalPages || payload?.totalPages || 1,
    totalItems: meta.totalItems ?? payload?.totalItems ?? (Array.isArray(list) ? list.length : 0),
  };
}

export async function fetchProductById(shopProductId, signal) {
  if (!shopProductId) return null;
  const response = await fetch(`${API_BASE_URL}/api/customer/products/${shopProductId}`, {
    method: 'GET',
    headers: { Accept: 'application/json' },
    signal,
  });
  const contentType = response.headers?.get?.('content-type') || '';
  if (!response.ok || !contentType.includes('application/json')) {
    return null;
  }
  const payload = await response.json();
  return payload?.data || payload || null;
}
