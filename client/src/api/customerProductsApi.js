import { PREVIEW_PRODUCTS_BY_PINCODE } from '../data/mockData';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || '';

export function buildProductsQueryUrl({
  pincode,
  q = '',
  category = '',
  sort = 'lowest_price',
  page = 1,
}) {
  const params = new URLSearchParams();
  params.set('pincode', pincode);
  params.set('sort', sort);
  if (q.trim()) params.set('q', q.trim());
  if (category) params.set('category', category);
  if (page > 1) params.set('page', String(page));

  return `${API_BASE_URL}/api/customer/products?${params.toString()}`;
}

/**
 * Fires backend query for products available in the given pincode at lowest price.
 * All nearby-area matching, shop selection, and lowest-price filtering are handled by the backend.
 * When the Express backend is not connected yet, returns static UI preview entries keyed only by sample pincode.
 */
export async function fetchProductsByPincode(queryParams, signal) {
  const url = buildProductsQueryUrl(queryParams);

  try {
    const response = await fetch(url, {
      method: 'GET',
      headers: { Accept: 'application/json' },
      signal,
    });

    const contentType = response.headers.get('content-type') || '';
    if (response.ok && contentType.includes('application/json')) {
      const data = await response.json();
      return {
        url,
        isPreviewFallback: false,
        products: Array.isArray(data.products) ? data.products : [],
        totalPages: data.totalPages || 1,
        totalItems: data.totalItems ?? (Array.isArray(data.products) ? data.products.length : 0),
      };
    }
  } catch (err) {
    if (err?.name === 'AbortError') {
      throw err;
    }
  }

  const previewProducts = PREVIEW_PRODUCTS_BY_PINCODE[queryParams.pincode] || [];
  return {
    url,
    isPreviewFallback: true,
    products: previewProducts,
    totalPages: 1,
    totalItems: previewProducts.length,
  };
}
