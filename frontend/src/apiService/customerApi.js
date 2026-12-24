'use client';

import { apiRequest } from './apiClient';

function toQueryString(params = {}) {
  const entries = Object.entries(params).filter(
    ([, val]) => val !== undefined && val !== null && val !== ''
  );
  if (entries.length === 0) return '';
  return `?${new URLSearchParams(entries).toString()}`;
}

export function normalizeAddressLabel(label) {
  const clean = String(label || '').trim().toLowerCase();
  if (clean === 'home') return 'Home';
  if (clean === 'office' || clean === 'work') return 'Office';
  return 'Other';
}

export function normalizePaymentMethodForApi(method) {
  if (method === 'Cash on Delivery' || method === 'COD') return 'COD';
  return method;
}

// ============================================================================
// Mappers (Supabase DB rows -> Frontend UI shape)
// ============================================================================

export function mapAddressFromApi(row) {
  if (!row) return null;
  return {
    id: row.customer_addresses_id || row.id,
    label: row.label || 'Home',
    fullName: row.full_name || row.fullName || '',
    phone: row.phone || '',
    street: row.street || '',
    landmark: row.landmark || '',
    city: row.city || '',
    state: row.state || '',
    pincode: row.pincode || '',
    isDefault: Boolean(row.is_default),
  };
}

export function mapCartLineFromApi(line) {
  if (!line) return null;
  return {
    id: line.shopProductId,
    cartItemId: line.cartItemId,
    masterProductId: line.masterProductId || '',
    shopId: line.shopId || '',
    shopName: line.shopName || 'Partner Store',
    name: line.name || 'Product',
    unit: line.unit || '1 unit',
    quantity: Number(line.quantity || 1),
    price: Number(line.unitPrice || 0),
    mrp: Number(line.mrp || line.unitPrice || 0),
    stock: line.availableStock !== undefined ? Number(line.availableStock) : undefined,
    emoji: '🛒',
  };
}

export function mapCustomerOrderFromApi(row) {
  if (!row) return null;
  const snap = row.address_snapshot || {};
  const payment = Array.isArray(row.payments) ? row.payments[0] : null;
  const assignment = Array.isArray(row.delivery_assignments) ? row.delivery_assignments[0] : null;
  const partnerName = assignment?.delivery_partners?.name || 'Auto-assigned upon acceptance';

  let paymentSummary = payment?.payment_method || 'COD';
  if (payment?.payment_method === 'UPI' && payment?.upi_id_masked) {
    paymentSummary = `${payment.upi_app || 'UPI'} (${payment.upi_id_masked})`;
  } else if (payment?.payment_method === 'Card' && payment?.card_last4) {
    paymentSummary = `Card ending ${payment.card_last4}`;
  } else if (payment?.payment_method === 'Net Banking' && payment?.bank_ifsc) {
    paymentSummary = `Net Banking (${payment.bank_ifsc})`;
  } else if (payment?.payment_method === 'COD') {
    paymentSummary = 'Cash on Delivery';
  }

  return {
    id: row.order_code || row.id,
    rawId: row.id,
    batchId: row.order_code || row.id,
    invoiceNumber: row.invoice_number || `INV-${row.order_code || row.id}`,
    date: String(row.created_at || '').slice(0, 10),
    shopId: row.shop_id || '',
    shopName: row.shops?.shop_name || 'Partner Store',
    status: row.status || 'placed',
    paymentMethod: payment?.payment_method || 'COD',
    paymentStatus: payment?.payment_status || 'pending',
    paymentSummary,
    deliveryPartner: partnerName,
    deliveryPartnerPhone: assignment?.delivery_partners?.phone || '',
    address: {
      fullName: snap.full_name || snap.fullName || '',
      phone: snap.phone || '',
      street: snap.street || '',
      city: snap.city || '',
      state: snap.state || '',
      pincode: row.pincode || snap.pincode || '',
    },
    subtotal: Number(row.subtotal || 0),
    discount: Number(row.discount_total || 0),
    taxAmount: Number(row.tax_amount || 0),
    deliveryFee: Number(row.delivery_fee || 0),
    total: Number(row.total_amount || 0),
    items: (row.order_items || []).map((item) => ({
      orderItemId: item.id,
      productId: item.shop_product_id || item.master_product_id || item.id,
      shopProductId: item.shop_product_id || null,
      masterProductId: item.master_product_id || null,
      name: item.product_name_snapshot || 'Product',
      unit: item.unit_snapshot || '',
      quantity: Number(item.quantity || 1),
      price: Number(item.unit_price || 0),
      mrp: Number(item.mrp_snapshot || item.unit_price || 0),
      emoji: '🛒',
    })),
    statusHistory: row.order_status_history || [],
  };
}

// ============================================================================
// Customer API Endpoints
// ============================================================================

export async function notifyOutOfStockApi(shopProductId, pincode) {
  const res = await apiRequest(`/api/customer/products/${shopProductId}/notify`, {
    method: 'POST',
    body: { pincode },
    role: 'customer',
  });
  return res?.data?.subscription;
}

export async function listAddressesApi() {
  const res = await apiRequest('/api/customer/addresses', { role: 'customer' });
  return (res?.data?.addresses || []).map(mapAddressFromApi);
}

export async function createAddressApi(payload) {
  const res = await apiRequest('/api/customer/addresses', {
    method: 'POST',
    body: {
      ...payload,
      label: normalizeAddressLabel(payload.label),
    },
    role: 'customer',
  });
  return mapAddressFromApi(res?.data?.address);
}

export async function updateAddressApi(addressId, payload) {
  const res = await apiRequest(`/api/customer/addresses/${addressId}`, {
    method: 'PATCH',
    body: {
      ...payload,
      ...(payload.label !== undefined ? { label: normalizeAddressLabel(payload.label) } : {}),
    },
    role: 'customer',
  });
  return mapAddressFromApi(res?.data?.address);
}

export async function deleteAddressApi(addressId) {
  return apiRequest(`/api/customer/addresses/${addressId}`, {
    method: 'DELETE',
    role: 'customer',
  });
}

export async function getCartApi() {
  const res = await apiRequest('/api/customer/cart', { role: 'customer' });
  return {
    items: (res?.data?.items || []).map(mapCartLineFromApi),
    totals: res?.data?.totals || null,
  };
}

export async function addCartItemApi(shopProductId, quantity = 1) {
  const res = await apiRequest('/api/customer/cart/items', {
    method: 'POST',
    body: { shopProductId, quantity: Number(quantity) },
    role: 'customer',
  });
  return res?.data?.item;
}

export async function updateCartItemApi(cartItemId, quantity) {
  const res = await apiRequest(`/api/customer/cart/items/${cartItemId}`, {
    method: 'PATCH',
    body: { quantity: Number(quantity) },
    role: 'customer',
  });
  return res?.data;
}

export async function deleteCartItemApi(cartItemId) {
  return apiRequest(`/api/customer/cart/items/${cartItemId}`, {
    method: 'DELETE',
    role: 'customer',
  });
}

export async function validateOfferApi(code, subtotal) {
  const res = await apiRequest('/api/customer/offers/validate', {
    method: 'POST',
    body: { code: String(code || '').trim(), subtotal: Number(subtotal || 0) },
    role: 'customer',
  });
  return res?.data;
}

export async function checkoutOrderApi({
  addressId = null,
  addressSnapshot = null,
  paymentMethod,
  paymentDetails = {},
  couponCode = '',
}) {
  const res = await apiRequest('/api/customer/orders/checkout', {
    method: 'POST',
    body: {
      ...(addressId ? { addressId } : {}),
      ...(addressSnapshot ? { addressSnapshot } : {}),
      paymentMethod: normalizePaymentMethodForApi(paymentMethod),
      paymentDetails,
      ...(couponCode ? { couponCode } : {}),
    },
    role: 'customer',
  });
  return {
    orders: (res?.data?.orders || []).map(mapCustomerOrderFromApi),
    paymentMethod: res?.data?.paymentMethod,
  };
}

export async function listCustomerOrdersApi({ type = '', q = '', from = '', to = '' } = {}) {
  const res = await apiRequest(
    `/api/customer/orders${toQueryString({ type, q, from, to })}`,
    { role: 'customer' }
  );
  return (res?.data?.orders || []).map(mapCustomerOrderFromApi);
}

export async function getCustomerOrderDetailApi(orderId) {
  const res = await apiRequest(`/api/customer/orders/${orderId}`, { role: 'customer' });
  return mapCustomerOrderFromApi(res?.data?.order);
}

export async function cancelCustomerOrderApi(orderId, reason = 'Cancelled by customer') {
  const res = await apiRequest(`/api/customer/orders/${orderId}/cancel`, {
    method: 'POST',
    body: { reason },
    role: 'customer',
  });
  return res?.data?.order;
}

export function normalizeInvoiceFromApi(inv) {
  if (!inv) return null;
  const subtotal = Number(inv.totals?.subtotal ?? inv.subtotal ?? 0);
  const discount = Number(inv.totals?.discount ?? inv.discountTotal ?? inv.discount ?? 0);
  const taxRatePercent = Number(inv.totals?.taxRatePercent ?? inv.taxRatePercent ?? 5);
  const deliveryFee = Number(inv.totals?.deliveryFee ?? inv.deliveryFee ?? 0);
  const finalPayable = Number(
    inv.totals?.finalPayable ?? inv.totalAmount ?? inv.total ?? subtotal - discount + deliveryFee
  );
  const rawTax = inv.totals?.taxAmount ?? inv.taxAmount;
  const taxAmount =
    rawTax !== undefined && rawTax !== null && !(Number(rawTax) === 0 && subtotal > 0)
      ? Number(rawTax)
      : Math.round(((Math.max(0, subtotal - discount) * taxRatePercent) / (100 + taxRatePercent)) * 100) /
        100;

  return {
    ...inv,
    shop: {
      ...(inv.shop || {}),
      shop_name: inv.shop?.shop_name || inv.shop?.name || '',
      gst_number: inv.shop?.gst_number || inv.shop?.gstNumber || '',
    },
    items: (inv.items || []).map((item) => {
      const unitPrice = Number(item.unit_price ?? item.price ?? 0);
      const qty = Number(item.quantity ?? 1);
      return {
        ...item,
        product_name_snapshot: item.product_name_snapshot || item.name || 'Product',
        unit_snapshot: item.unit_snapshot || item.unit || '',
        quantity: qty,
        unit_price: unitPrice,
        line_total: Math.round(unitPrice * qty * 100) / 100,
      };
    }),
    totals: {
      subtotal,
      discount,
      taxRatePercent,
      taxAmount,
      deliveryFee,
      finalPayable,
    },
  };
}

export async function getOrderInvoiceApi(orderId) {
  const res = await apiRequest(`/api/customer/orders/${orderId}/invoice`, {
    role: 'customer',
  });
  return normalizeInvoiceFromApi(res?.data?.invoice);
}

export async function requestReturnOrReplacementApi(
  orderId,
  { orderItemId = null, requestType, reason, note = '' }
) {
  const res = await apiRequest(`/api/customer/orders/${orderId}/returns`, {
    method: 'POST',
    body: {
      ...(orderItemId ? { orderItemId } : {}),
      requestType,
      reason,
      note,
    },
    role: 'customer',
  });
  return res?.data?.ticket;
}

export async function ratePurchasedProductApi({ orderId, masterProductId, rating, comment = '' }) {
  const res = await apiRequest('/api/customer/ratings', {
    method: 'POST',
    body: {
      orderId,
      masterProductId,
      rating: Number(rating),
      comment,
    },
    role: 'customer',
  });
  return res?.data?.rating;
}
