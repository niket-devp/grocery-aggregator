'use client';

import { apiRequest } from './apiClient';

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

export function mapShopFromApi(row) {
  if (!row) return null;
  const userInfo = row.users || {};
  const docs = Array.isArray(row.documents)
    ? row.documents.map((doc) => ({
        id: doc.id,
        documentType: doc.document_type || 'document',
        documentNumber: doc.document_number || '',
        fileName: doc.file_name || 'file',
        fileUrl: doc.file_url || '',
        verificationStatus: doc.verification_status || 'pending',
        uploadedAt: doc.uploaded_at || '',
      }))
    : [];

  const photoDocs = docs.filter((d) => String(d.documentType).startsWith('shop_photo'));
  const kycDocs = docs.filter((d) => !String(d.documentType).startsWith('shop_photo'));
  const loc = [row.city, row.pincode ? `(${row.pincode})` : ''].filter(Boolean).join(' ');
  const openHours =
    typeof row.opening_hours === 'string'
      ? row.opening_hours
      : row.opening_hours?.label ||
        (row.opening_hours?.open && row.opening_hours?.close
          ? `${row.opening_hours.open} - ${row.opening_hours.close}`
          : '');

  return {
    id: row.shop_id || row.id,
    userId: row.user_id || '',
    username: userInfo.username || row.username || '',
    name: row.shop_name || row.name || '',
    owner: row.owner_name || userInfo.fullname || row.owner || '',
    email: row.email || userInfo.email || '',
    phone: row.phone || userInfo.phone || '',
    gstNumber: row.gst_number || '',
    fssaiLicence: row.fssai_licence || row.licenseNumber || '',
    licenseNumber: row.fssai_licence || row.licenseNumber || '',
    address: row.address || '',
    city: row.city || loc || '',
    pincode: row.pincode || '',
    openingHours: openHours,
    status: row.status || 'pending',
    isAcceptingOrders: row.is_accepting_orders !== false,
    approvedAt: row.approved_at || '',
    createdAt: row.created_at || '',
    documents: docs,
    photoName:
      photoDocs.map((d) => d.fileName).join(', ') || row.photoName || '',
    photoUrl: photoDocs[0]?.fileUrl || row.photoUrl || '',
    documentName:
      kycDocs.map((d) => d.fileName).join(', ') || row.documentName || '',
    documentUrl: kycDocs[0]?.fileUrl || row.documentUrl || '',
  };
}

export function mapDeliveryPartnerFromApi(row) {
  if (!row) return null;
  const userInfo = row.users || {};
  return {
    id: row.id,
    userId: row.user_id || '',
    name: row.name || userInfo.fullname || '',
    email: row.email || userInfo.email || '',
    phone: row.phone || userInfo.phone || '',
    address: row.address || userInfo.address || '',
    city: row.city || '',
    pincode: row.pincode || '',
    vehicleType: row.vehicle_type || 'EV Scooter',
    vehicleNumber: row.vehicle_number || '',
    licenseNumber: row.license_number || '',
    status: row.status || 'pending',
    availability: row.availability || 'offline',
    rating: Number(row.rating || 5),
    createdAt: row.created_at || '',
  };
}

export function mapMasterProductFromApi(row) {
  if (!row) return null;
  const rules = Array.isArray(row.product_pincode_rules) ? row.product_pincode_rules : [];
  const allowedPincodes = rules
    .filter((r) => r.access_type === 'allowed')
    .map((r) => r.pincode);
  const restrictedPincodes = rules
    .filter((r) => r.access_type === 'blocked')
    .map((r) => r.pincode);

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
    status: row.status || 'active',
    allowedPincodes,
    restrictedPincodes,
  };
}

export function mapRequestsFromApi({ permissions = [], productRequests = [] } = {}) {
  const permItems = permissions.map((item) => ({
    id: item.id,
    requestKind: 'permission',
    kindLabel: 'Catalog Permission',
    shopId: item.shop_id,
    shopName: item.shops?.shop_name || 'Shop',
    productName: item.master_products?.name || 'Master Product',
    unit: item.master_products?.unit || '',
    mrp: Number(item.master_products?.mrp || 0),
    status: item.status || 'pending',
    createdAt: item.created_at || '',
  }));

  const newProductItems = productRequests.map((item) => ({
    id: item.id,
    requestKind: 'product_request',
    kindLabel: 'New Product',
    shopId: item.shop_id,
    shopName: item.shops?.shop_name || 'Shop',
    productName: item.product_name || 'Product',
    category: item.categories?.name || '',
    unit: item.unit_label || '',
    mrp: Number(item.proposed_mrp || 0),
    status: item.status || 'pending',
    createdAt: item.created_at || '',
  }));

  return [...permItems, ...newProductItems].sort((a, b) =>
    String(b.createdAt).localeCompare(String(a.createdAt))
  );
}

export function mapStockFromApi(row) {
  if (!row) return null;
  const threshold = Number(row.threshold ?? row.master_products?.threshold ?? row.min_stock ?? 5);
  const mrp = Number(row.mrp || 0);
  const discount = Number(row.discount || 0);
  return {
    id: row.shop_products_id || row.id,
    shopId: row.shop_id || row.shops?.shop_id || '',
    shopName: row.shops?.shop_name || 'Shop',
    productId: row.master_products_id || '',
    product: row.master_products?.name || 'Product',
    unit: row.quantity || row.master_products?.unit || '',
    price: Math.max(0, Number((mrp - discount).toFixed(2))),
    mrp,
    stock: Number(row.stock || 0),
    threshold,
    isLowStock: Boolean(row.isLowStock ?? Number(row.stock || 0) <= threshold),
  };
}

export function mapOrderFromApi(row) {
  if (!row) return null;
  const snap = row.address_snapshot || {};
  const assignments = Array.isArray(row.delivery_assignments) ? row.delivery_assignments : [];
  const activeAssignment = assignments[0];
  const partnerName = activeAssignment?.delivery_partners?.name || 'Unassigned';

  return {
    id: row.order_code || row.id,
    rawId: row.id,
    shopId: row.shop_id || '',
    shopName: row.shops?.shop_name || 'Shop',
    customer: row.users?.fullname || snap.full_name || 'Customer',
    customerPhone: row.users?.phone || snap.phone || '',
    pincode: row.pincode || snap.pincode || row.shops?.pincode || '',
    address:
      [snap.street, snap.landmark, snap.city].filter(Boolean).join(', ') ||
      'Customer Delivery Address',
    deliveryPartner: partnerName,
    total: Number(row.total_amount || 0),
    platformMargin: Number(row.platform_margin_amount || 0),
    shopkeeperPayout: Number(row.shopkeeper_payout_amount || 0),
    deliveryPayout: Number(row.delivery_payout_amount || 0),
    settlementStatus: row.settlement_status || 'pending',
    status: row.status || 'placed',
    date: String(row.created_at || '').slice(0, 10),
    createdAt: row.created_at || '',
    items: (row.order_items || []).map((item) => ({
      name: item.product_name_snapshot || 'Item',
      unit: item.unit_snapshot || '',
      qty: Number(item.quantity || 1),
      price: Number(item.unit_price || 0),
    })),
  };
}

export function mapMarginsFromApi(rows = []) {
  let globalMargin = null;
  const categoryMargins = {};

  rows.forEach((row) => {
    const entry = {
      id: row.id,
      categoryId: row.category_id || null,
      platformPercent: Number(row.platform_percent ?? 10),
      shopkeeperPercent: Number(row.shopkeeper_percent ?? 80),
      deliveryPercent: Number(row.delivery_percent ?? 10),
    };
    if (!row.category_id) {
      globalMargin = entry;
    } else if (row.categories?.name) {
      categoryMargins[row.categories.name] = entry;
    }
  });

  return { globalMargin, categoryMargins };
}

// ============================================================================
// Admin API Endpoints
// ============================================================================

export async function getAdminShopkeepersApi(status = '') {
  const res = await apiRequest(`/api/admin/shopkeepers${toQueryString({ status })}`, {
    role: 'admin',
  });
  return (res?.data?.shopkeepers || []).map(mapShopFromApi);
}

export async function createAdminShopkeeperApi(payload) {
  const res = await apiRequest('/api/admin/shopkeepers', {
    method: 'POST',
    body: payload,
    role: 'admin',
  });
  return {
    shopkeeper: mapShopFromApi(res?.data?.shopkeeper),
    tempPassword: res?.data?.tempPassword || null,
  };
}

export async function updateAdminShopkeeperApi(shopId, payload) {
  const res = await apiRequest(`/api/admin/shopkeepers/${shopId}`, {
    method: 'PATCH',
    body: payload,
    role: 'admin',
  });
  return mapShopFromApi(res?.data?.shopkeeper);
}

export async function updateAdminShopkeeperStatusApi(shopId, status) {
  const res = await apiRequest(`/api/admin/shopkeepers/${shopId}/status`, {
    method: 'PATCH',
    body: { status },
    role: 'admin',
  });
  return mapShopFromApi(res?.data?.shopkeeper);
}

export async function deleteAdminShopkeeperApi(shopId) {
  return apiRequest(`/api/admin/shopkeepers/${shopId}`, {
    method: 'DELETE',
    role: 'admin',
  });
}

export async function getAdminCustomersApi() {
  const res = await apiRequest('/api/admin/customers', { role: 'admin' });
  return res?.data?.customers || [];
}

export async function updateAdminCustomerStatusApi(userId, isActive) {
  return apiRequest(`/api/admin/customers/${userId}/status`, {
    method: 'PATCH',
    body: { isActive },
    role: 'admin',
  });
}

export async function getAdminDeliveryPartnersApi(status = '') {
  const res = await apiRequest(`/api/admin/delivery-partners${toQueryString({ status })}`, {
    role: 'admin',
  });
  return (res?.data?.deliveryPartners || []).map(mapDeliveryPartnerFromApi);
}

export async function createAdminDeliveryPartnerApi(payload) {
  const res = await apiRequest('/api/admin/delivery-partners', {
    method: 'POST',
    body: payload,
    role: 'admin',
  });
  return {
    deliveryPartner: mapDeliveryPartnerFromApi(res?.data?.deliveryPartner),
    tempPassword: res?.data?.tempPassword || null,
  };
}

export async function updateAdminDeliveryPartnerApi(partnerId, payload) {
  const res = await apiRequest(`/api/admin/delivery-partners/${partnerId}`, {
    method: 'PATCH',
    body: payload,
    role: 'admin',
  });
  return mapDeliveryPartnerFromApi(res?.data?.deliveryPartner);
}

export async function updateAdminDeliveryPartnerStatusApi(partnerId, status) {
  const res = await apiRequest(`/api/admin/delivery-partners/${partnerId}/status`, {
    method: 'PATCH',
    body: { status },
    role: 'admin',
  });
  return mapDeliveryPartnerFromApi(res?.data?.deliveryPartner);
}

export async function deleteAdminDeliveryPartnerApi(partnerId) {
  return apiRequest(`/api/admin/delivery-partners/${partnerId}`, {
    method: 'DELETE',
    role: 'admin',
  });
}

export async function getAdminProductsApi() {
  const res = await apiRequest('/api/admin/products', { role: 'admin' });
  return {
    categories: res?.data?.categories || [],
    products: (res?.data?.products || []).map(mapMasterProductFromApi),
  };
}

export async function createAdminProductApi(payload) {
  const res = await apiRequest('/api/admin/products', {
    method: 'POST',
    body: payload,
    role: 'admin',
  });
  return mapMasterProductFromApi(res?.data?.product);
}

export async function updateAdminProductApi(productId, payload) {
  const res = await apiRequest(`/api/admin/products/${productId}`, {
    method: 'PATCH',
    body: payload,
    role: 'admin',
  });
  return mapMasterProductFromApi(res?.data?.product);
}

export async function deleteAdminProductApi(productId) {
  return apiRequest(`/api/admin/products/${productId}`, {
    method: 'DELETE',
    role: 'admin',
  });
}

export async function setProductPincodeRuleApi(productId, { pincode, accessType }) {
  const res = await apiRequest(`/api/admin/products/${productId}/pincode-rules`, {
    method: 'PUT',
    body: { pincode, accessType },
    role: 'admin',
  });
  return res?.data?.rule;
}

export async function deleteProductPincodeRuleApi(productId, pincode) {
  return apiRequest(`/api/admin/products/${productId}/pincode-rules/${pincode}`, {
    method: 'DELETE',
    role: 'admin',
  });
}

export async function getPincodeNeighborsApi(sourcePincode = '') {
  const res = await apiRequest(
    `/api/admin/pincode-neighbors${toQueryString({ sourcePincode })}`,
    { role: 'admin' }
  );
  return res?.data?.neighbors || [];
}

export async function savePincodeNeighborApi(payload) {
  const res = await apiRequest('/api/admin/pincode-neighbors', {
    method: 'POST',
    body: payload,
    role: 'admin',
  });
  return res?.data?.neighbor;
}

export async function deletePincodeNeighborApi(id) {
  return apiRequest(`/api/admin/pincode-neighbors/${id}`, {
    method: 'DELETE',
    role: 'admin',
  });
}

export async function getAdminRequestsApi() {
  const res = await apiRequest('/api/admin/requests', { role: 'admin' });
  return mapRequestsFromApi(res?.data || {});
}

export async function resolvePermissionApi(id, status) {
  const res = await apiRequest(`/api/admin/permissions/${id}`, {
    method: 'PATCH',
    body: { status },
    role: 'admin',
  });
  return res?.data?.permission;
}

export async function resolveProductRequestApi(id, status) {
  const res = await apiRequest(`/api/admin/product-requests/${id}`, {
    method: 'PATCH',
    body: { status },
    role: 'admin',
  });
  return res?.data?.productRequest;
}

export async function getAdminStockApi({ shopId = '', lowStockOnly = false } = {}) {
  const res = await apiRequest(
    `/api/admin/stock${toQueryString({
      shopId,
      lowStockOnly: lowStockOnly ? 'true' : '',
    })}`,
    { role: 'admin' }
  );
  return (res?.data?.stock || []).map(mapStockFromApi);
}

export async function notifyShopLowStockApi({ shopId, productName, stock, threshold }) {
  const res = await apiRequest('/api/admin/stock/notify', {
    method: 'POST',
    body: { shopId, productName, stock, threshold },
    role: 'admin',
  });
  return res?.data?.notification;
}

export async function getAdminOrdersApi({ status = '', shopId = '' } = {}) {
  const res = await apiRequest(`/api/admin/orders${toQueryString({ status, shopId })}`, {
    role: 'admin',
  });
  return (res?.data?.orders || []).map(mapOrderFromApi);
}

export async function getAdminMarginsApi() {
  const res = await apiRequest('/api/admin/margins', { role: 'admin' });
  return mapMarginsFromApi(res?.data?.margins || []);
}

export async function saveAdminMarginApi({
  categoryId = null,
  platformPercent,
  shopkeeperPercent,
  deliveryPercent,
}) {
  const res = await apiRequest('/api/admin/margins', {
    method: 'PUT',
    body: {
      categoryId: categoryId || null,
      platformPercent: Number(platformPercent),
      shopkeeperPercent: Number(shopkeeperPercent),
      deliveryPercent: Number(deliveryPercent),
    },
    role: 'admin',
  });
  return res?.data?.margin;
}

export async function getAdminRevenueReportApi({ from = '', to = '', shopId = '' } = {}) {
  const res = await apiRequest(
    `/api/admin/reports/revenue${toQueryString({ from, to, shopId })}`,
    { role: 'admin' }
  );
  return res?.data?.report || [];
}

export async function markOrderSettlementPaidApi(orderId) {
  return apiRequest(`/api/admin/orders/${orderId}/settlement-paid`, {
    method: 'PATCH',
    role: 'admin',
  });
}
