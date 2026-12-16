import { PREVIEW_PRODUCTS_BY_PINCODE } from '../data/mockData';
import { parseUnitValue } from '../constants/units';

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

function applyOfflinePreviewFilters(
  products,
  { q = '', category = '', unit = '', sort = 'lowest_price' }
) {
  const query = q.trim().toLowerCase();
  const filtered = products.filter((item) => {
    const matchesQuery =
      !query ||
      item.name.toLowerCase().includes(query) ||
      item.shopName.toLowerCase().includes(query);
    const matchesCategory = !category || item.category === category;
    const matchesUnit =
      !unit ||
      item.unit === unit ||
      parseUnitValue(item.unit).unit.toLowerCase() === unit.toLowerCase();
    return matchesQuery && matchesCategory && matchesUnit;
  });

  if (sort === 'lowest_price') {
    return [...filtered].sort((a, b) => a.price - b.price);
  }
  if (sort === 'rating') {
    return [...filtered].sort((a, b) => b.rating - a.rating);
  }
  return filtered;
}

/**
 * Fires backend query for products available in the given pincode at lowest price.
 * When the Express backend is not connected yet, returns local mock JSON entries for the given pincode.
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

  const pincodeList = PREVIEW_PRODUCTS_BY_PINCODE[queryParams.pincode] || [];
  const previewProducts = applyOfflinePreviewFilters(pincodeList, queryParams);

  return {
    url,
    isPreviewFallback: true,
    products: previewProducts,
    totalPages: 1,
    totalItems: previewProducts.length,
  };
}
