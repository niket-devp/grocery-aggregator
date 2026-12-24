'use client';

import { apiRequest } from './apiClient';
import { uploadFileApi } from './uploadApi';

function toQueryString(params = {}) {
  const entries = Object.entries(params).filter(
    ([, val]) => val !== undefined && val !== null && val !== ''
  );
  if (entries.length === 0) return '';
  return `?${new URLSearchParams(entries).toString()}`;
}

// ============================================================================
// Mappers (Supabase DB rows -> Frontend UI shape)
// ============================================================================

export function mapShopProfileFromApi(shop, authUser = null) {
  if (!shop && !authUser) return null;
  const openHours =
    typeof shop?.opening_hours === 'string'
      ? shop.opening_hours
      : shop?.opening_hours?.label ||
        (shop?.opening_hours?.open && shop?.opening_hours?.close
          ? `${shop.opening_hours.open} - ${shop.opening_hours.close}`
          : '');

  return {
    shopId: shop?.shop_id || '',
    shopName: shop?.shop_name || '',
    ownerName: shop?.owner_name || authUser?.fullname || '',
    username: authUser?.username || '',
    email: shop?.email || authUser?.email || '',
    phone: shop?.phone || authUser?.phone || '',
    gstNumber: shop?.gst_number || '',
    fssaiLicence: shop?.fssai_licence || '',
    address: shop?.address || authUser?.address || '',
    city: shop?.city || '',
    pincode: shop?.pincode || '',
    operatingHours: openHours,
    photoName: '',
    photoUrl: authUser?.photo || '',
    documentName: '',
    availability: shop?.is_accepting_orders === false ? 'offline' : 'active',
    verificationStatus: shop?.status || 'pending',
    notificationsEnabled: authUser?.notification_status !== false,
  };
}

export function mapCatalogProductFromApi(row, permissions = []) {
  if (!row) return null;
  const matchedPerm = permissions.find((p) => p.master_product_id === row.master_products_id);
  return {
    id: row.master_products_id || row.id,
    categoryId: row.category_id || row.categories?.category_id || '',
    category: row.categories?.name || row.category || 'Grocery',
    name: row.name || '',
    unit: row.unit || '1 kg',
    mrp: Number(row.mrp || 0),
    threshold: Number(row.threshold ?? 5),
    description: row.description || '',
    imageUrl: row.image_url || '',
    permissionId: matchedPerm?.id || null,
    permissionStatus: matchedPerm?.status || null,
  };
}

export function mapShopProductFromApi(row) {
  if (!row) return null;
  const masterMrp = Number(row.master_products?.mrp || row.mrp || 0);
  const shopMrp = Number(row.mrp || masterMrp || 0);
  const discountRupees = Number(row.discount || 0);
  const sellingPrice = Math.max(0, Number((shopMrp - discountRupees).toFixed(2)));
  const discountPercent = shopMrp > 0 ? Math.round((discountRupees / shopMrp) * 100) : 0;

  return {
    id: row.shop_products_id || row.id,
    catalogId: row.master_products_id || '',
    name: row.master_products?.name || 'Product',
    category: row.master_products?.categories?.name || 'Grocery',
    unit: row.quantity || row.master_products?.unit || '1 unit',
    mrp: masterMrp || shopMrp,
    shopMrp,
    sellingPrice,
    discountRupees,
    discountPercent,
    stock: Number(row.stock || 0),
    reservedStock: Number(row.reserved_stock || 0),
    threshold: Number(row.min_stock ?? row.master_products?.threshold ?? 5),
    active: row.is_active !== false,
  };
}

export function mapProductRequestFromApi(row) {
  if (!row) return null;
  return {
    id: row.id,
    productName: row.product_name || '',
    categoryId: row.category_id || '',
    category: row.categories?.name || 'Grocery',
    unit: row.unit_label || '',
    proposedMrp: Number(row.proposed_mrp || 0),
    notes: row.notes || '',
    status: row.status || 'pending',
    submittedAt: String(row.created_at || '').slice(0, 10),
  };
}

export function mapShopOrderFromApi(row) {
  if (!row) return null;
  const parent = row.orders || {};
  const snap = parent.address_snapshot || {};
  const customerName = parent.users?.fullname || snap.full_name || 'Customer';
  const customerPhone = parent.users?.phone || snap.phone || '';
  const payment = Array.isArray(parent.payments) ? parent.payments[0] : null;
  const address =
    [snap.street, snap.landmark, snap.city, parent.pincode || snap.pincode]
      .filter(Boolean)
      .join(', ') || 'Customer Address';

  return {
    id: parent.order_code || row.id,
    rawId: row.id,
    orderId: row.order_id,
    customer: customerName,
    customerPhone,
    address,
    pincode: parent.pincode || snap.pincode || '',
    paymentMethod: payment?.payment_method || 'COD',
    paymentStatus: payment?.payment_status || 'pending',
    subtotal: Number(row.subtotal || 0),
    discountTotal: Number(row.discount_total || 0),
    total: Number(row.total_amount || 0),
    status: row.status || 'placed',
    stockDeducted: Boolean(row.stock_deducted),
    date: String(row.created_at || '').slice(0, 10),
    createdAt: row.created_at || '',
    items: (row.order_items || []).map((item) => ({
      id: item.id,
      productId: item.shop_product_id || item.id,
      name: item.product_name_snapshot || 'Item',
      unit: item.unit_snapshot || '',
      quantity: Number(item.quantity || 1),
      price: Number(item.unit_price || 0),
    })),
  };
}

export function mapShopReturnFromApi(row) {
  if (!row) return null;
  const parent = row.orders || {};
  const orderItem = row.order_items || {};
  return {
    id: row.id,
    orderId: parent.order_code || row.order_id,
    customer: parent.users?.fullname || 'Customer',
    customerPhone: parent.users?.phone || '',
    productName: orderItem.product_name_snapshot || 'Order Items',
    quantity: Number(orderItem.quantity || 1),
    requestType: row.request_type || 'return',
    reason: row.reason || '',
    status: row.status || 'requested',
    restocked: Boolean(row.restocked),
    requestedAt: String(row.requested_at || '').slice(0, 10),
  };
}

export function mapShopNotificationFromApi(row) {
  if (!row) return null;
  const meta = row.metadata || {};
  const type = row.type || 'info';
  const isStockType = type === 'low_stock_alert' || type === 'out_of_stock';
  return {
    id: row.id,
    type,
    title: row.title || 'Notification',
    message: row.message || '',
    metadata: meta,
    shopId: meta.shop_id || null,
    shopName: meta.shop_name || '',
    shopStatus: meta.status || '',
    previousStatus: meta.previous_status || '',
    username: meta.username || '',
    password: meta.temporaryPassword || '',
    productName: meta.productName || '',
    stock: meta.stock ?? null,
    threshold: meta.threshold ?? null,
    status: isStockType
      ? Number(meta.stock) <= 0
        ? 'out_of_stock'
        : 'low_stock'
      : meta.status || 'info',
    read: Boolean(row.is_read),
    createdAt: String(row.created_at || '').slice(0, 10),
  };
}

export function aggregateSalesHistoryFromOrders(orders = []) {
  const byDay = new Map();
  orders.forEach((order) => {
    if (order.status === 'rejected' || order.status === 'cancelled') return;
    const day = order.date || String(order.createdAt || '').slice(0, 10);
    if (!day) return;
    const existing = byDay.get(day) || {
      id: day,
      date: day,
      orders: 0,
      revenue: 0,
      itemCounts: {},
    };
    existing.orders += 1;
    existing.revenue = Number((existing.revenue + Number(order.total || 0)).toFixed(2));
    (order.items || []).forEach((item) => {
      existing.itemCounts[item.name] =
        (existing.itemCounts[item.name] || 0) + Number(item.quantity || 1);
    });
    byDay.set(day, existing);
  });

  return Array.from(byDay.values())
    .map((entry) => {
      const topEntry = Object.entries(entry.itemCounts).sort((a, b) => b[1] - a[1])[0];
      return {
        id: entry.id,
        date: entry.date,
        orders: entry.orders,
        revenue: entry.revenue,
        topItem: topEntry ? topEntry[0] : '—',
      };
    })
    .sort((a, b) => String(b.date).localeCompare(String(a.date)));
}

// ============================================================================
// Shopkeeper Onboarding (Customer / Signed-in User Token)
// ============================================================================

export async function getMyShopApplicationApi() {
  const res = await apiRequest('/api/shopkeeper/my-application', { role: 'customer' });
  return res?.data?.shop || null;
}

export async function uploadShopDocuments({
  photoFile = null,
  photoFiles = [],
  documentFile = null,
  documentFiles = [],
  gstNumber = '',
  role = 'customer',
} = {}) {
  const resolvedPhotos = photoFiles?.length ? photoFiles : photoFile ? [photoFile] : [];
  const resolvedDocs = documentFiles?.length ? documentFiles : documentFile ? [documentFile] : [];
  const documents = [];

  for (let i = 0; i < resolvedPhotos.length; i += 1) {
    const file = resolvedPhotos[i];
    const uploaded = await uploadFileApi({ folder: 'shops', file, role });
    documents.push({
      documentType: i === 0 ? 'shop_photo' : `shop_photo_${i + 1}`,
      fileName: file.name || `shop_photo_${i + 1}.jpg`,
      fileUrl: uploaded?.publicUrl || uploaded?.path || '',
    });
  }

  for (let i = 0; i < resolvedDocs.length; i += 1) {
    const file = resolvedDocs[i];
    const uploaded = await uploadFileApi({ folder: 'documents', file, role });
    documents.push({
      documentType: i === 0 ? 'gst_or_license' : `gst_or_license_${i + 1}`,
      documentNumber: gstNumber || '',
      fileName: file.name || `business-doc-${i + 1}.pdf`,
      fileUrl: uploaded?.publicUrl || uploaded?.path || '',
    });
  }

  return documents;
}

export async function registerShopWithDocsApi(
  payload,
  { photoFile, photoFiles, documentFile, documentFiles } = {}
) {
  const documents = await uploadShopDocuments({
    photoFile,
    photoFiles,
    documentFile,
    documentFiles,
    gstNumber: payload.gstNumber || '',
    role: 'customer',
  });

  const res = await apiRequest('/api/shopkeeper/register', {
    method: 'POST',
    body: {
      ...payload,
      ...(documents.length > 0 ? { documents } : {}),
    },
    role: 'customer',
  });
  return res?.data?.shop;
}

// ============================================================================
// Shopkeeper Portal Endpoints (Shopkeeper Token)
// ============================================================================

export async function getShopProfileApi() {
  const res = await apiRequest('/api/shopkeeper/profile', { role: 'shopkeeper' });
  return res?.data?.shop;
}

export async function updateShopProfileApi(payload) {
  const res = await apiRequest('/api/shopkeeper/profile', {
    method: 'PATCH',
    body: payload,
    role: 'shopkeeper',
  });
  return res?.data?.shop;
}

export async function getShopCommonCatalogApi() {
  const res = await apiRequest('/api/shopkeeper/catalog', { role: 'shopkeeper' });
  const categories = res?.data?.categories || [];
  const permissions = res?.data?.permissions || [];
  const products = (res?.data?.products || []).map((row) =>
    mapCatalogProductFromApi(row, permissions)
  );
  return { categories, products, permissions };
}

export async function requestSellingPermissionApi(masterProductId) {
  const res = await apiRequest('/api/shopkeeper/permissions/request', {
    method: 'POST',
    body: { masterProductId },
    role: 'shopkeeper',
  });
  return res?.data?.permission;
}

export async function getShopProductRequestsApi() {
  const res = await apiRequest('/api/shopkeeper/product-requests', { role: 'shopkeeper' });
  return (res?.data?.productRequests || []).map(mapProductRequestFromApi);
}

export async function submitNewProductRequestApi(payload) {
  const res = await apiRequest('/api/shopkeeper/product-requests', {
    method: 'POST',
    body: payload,
    role: 'shopkeeper',
  });
  return mapProductRequestFromApi(res?.data?.productRequest);
}

export async function getShopProductsApi() {
  const res = await apiRequest('/api/shopkeeper/products', { role: 'shopkeeper' });
  return (res?.data?.products || []).map(mapShopProductFromApi);
}

export async function addShopProductApi(payload) {
  const res = await apiRequest('/api/shopkeeper/products', {
    method: 'POST',
    body: payload,
    role: 'shopkeeper',
  });
  return mapShopProductFromApi(res?.data?.product);
}

export async function updateShopProductApi(shopProductId, payload) {
  const res = await apiRequest(`/api/shopkeeper/products/${shopProductId}`, {
    method: 'PATCH',
    body: payload,
    role: 'shopkeeper',
  });
  return mapShopProductFromApi(res?.data?.product);
}

export async function deleteShopProductApi(shopProductId) {
  return apiRequest(`/api/shopkeeper/products/${shopProductId}`, {
    method: 'DELETE',
    role: 'shopkeeper',
  });
}

export async function getShopOrdersApi(tab = '') {
  const res = await apiRequest(`/api/shopkeeper/orders${toQueryString({ tab })}`, {
    role: 'shopkeeper',
  });
  if (tab === 'returned') {
    return (res?.data?.orders || []).map(mapShopReturnFromApi);
  }
  return (res?.data?.orders || []).map(mapShopOrderFromApi);
}

export async function acceptShopOrderApi(shopOrderId) {
  const res = await apiRequest(`/api/shopkeeper/orders/${shopOrderId}/accept`, {
    method: 'POST',
    role: 'shopkeeper',
  });
  return res?.data?.shopOrder;
}

export async function rejectShopOrderApi(shopOrderId, reason = 'Rejected by shopkeeper') {
  const res = await apiRequest(`/api/shopkeeper/orders/${shopOrderId}/reject`, {
    method: 'POST',
    body: { reason },
    role: 'shopkeeper',
  });
  return res?.data?.shopOrder;
}

export async function updateShopOrderStatusApi(shopOrderId, status) {
  const res = await apiRequest(`/api/shopkeeper/orders/${shopOrderId}/status`, {
    method: 'PATCH',
    body: { status },
    role: 'shopkeeper',
  });
  return res?.data?.shopOrder;
}

export async function receiveShopReturnApi(returnId) {
  const res = await apiRequest(`/api/shopkeeper/returns/${returnId}/receive`, {
    method: 'POST',
    role: 'shopkeeper',
  });
  return res?.data?.returnRecord;
}

export async function getShopSalesReportApi({ from = '', to = '' } = {}) {
  const res = await apiRequest(`/api/shopkeeper/reports/sales${toQueryString({ from, to })}`, {
    role: 'shopkeeper',
  });
  return (res?.data?.orders || []).map(mapShopOrderFromApi);
}

export async function getShopNotificationsApi() {
  const res = await apiRequest('/api/auth/notifications', { role: 'shopkeeper' });
  return (res?.data?.notifications || []).map(mapShopNotificationFromApi);
}

export async function markShopNotificationReadApi(id) {
  return apiRequest(`/api/auth/notifications/${id}/read`, {
    method: 'PATCH',
    role: 'shopkeeper',
  });
}

export async function deleteShopNotificationApi(id) {
  return apiRequest(`/api/auth/notifications/${id}`, {
    method: 'DELETE',
    role: 'shopkeeper',
  });
}
