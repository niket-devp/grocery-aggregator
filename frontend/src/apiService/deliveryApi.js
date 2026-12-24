'use client';

import { apiRequest } from './apiClient';

function toQueryString(params = {}) {
  const entries = Object.entries(params).filter(
    ([, val]) => val !== undefined && val !== null && val !== ''
  );
  if (entries.length === 0) return '';
  return `?${new URLSearchParams(entries).toString()}`;
}

export function mapDeliveryPartnerProfileFromApi(row) {
  if (!row) return null;
  const user = row.users || {};
  return {
    id: row.id || '',
    userId: row.user_id || '',
    name: row.name || user.fullname || '',
    username: user.username || row.username || '',
    email: user.email || row.email || '',
    phone: row.phone || user.phone || '',
    address: user.address || row.address || '',
    city: row.city || '',
    pincode: row.pincode || '',
    vehicleType: row.vehicle_type || '',
    vehicleNumber: row.vehicle_number || '',
    licenseNumber: row.license_number || '',
    availability: row.availability || 'available',
    verificationStatus: row.status || 'pending',
    status: row.status || 'pending',
    photoUrl: user.photo || row.photo || '',
    notificationsEnabled: user.notification_status ?? true,
  };
}

export function mapAssignmentFromApi(row) {
  if (!row) return null;
  const order = row.orders || {};
  const shop = order.shops || {};
  const customer = order.users || {};
  const snap = order.address_snapshot || {};
  const payment = Array.isArray(order.payments) ? order.payments[0] || {} : {};
  const assignmentStatus = row.assignment_status || 'assigned';
  const derivedStatus =
    assignmentStatus === 'assigned'
      ? order.status === 'packed'
        ? 'packed'
        : 'accepted'
      : assignmentStatus;
  const shopName = shop.shop_name || 'Partner Shop';
  const areaLabel = snap.city || snap.pincode || 'Customer Location';
  const isCod = payment.payment_method === 'COD';
  const orderTotal = Number(order.total_amount || 0);
  const baseFee = Number(row.base_fee || 0);
  const tip = Number(row.tip_amount || 0);
  const payout = Number(row.total_payout ?? baseFee + tip);

  return {
    id: order.order_code || row.order_id || row.id,
    assignmentId: row.id,
    orderId: row.order_id || order.id || '',
    assignmentStatus,
    status: derivedStatus,
    date: String(row.delivered_at || row.created_at || '').slice(0, 10),
    assignedBy: 'Auto-assigned by FreshCart',
    shopName,
    shopContact: shop.shop_name || 'Store Desk',
    shopPhone: shop.phone || '',
    pickupAddress: [shop.address, shop.pincode].filter(Boolean).join(', ') || 'Store Counter',
    customerName: snap.full_name || snap.fullName || customer.fullname || 'Customer',
    customerPhone: snap.phone || customer.phone || '',
    deliveryAddress:
      [snap.street, snap.city, snap.state, snap.pincode].filter(Boolean).join(', ') ||
      'Delivery Address',
    deliveryInstructions: order.delivery_instructions || '',
    route: `${shopName} -> ${areaLabel}`,
    distanceKm: Number(row.distance_km || 2.5),
    paymentMethod: payment.payment_method || 'COD',
    paymentStatus: payment.payment_status || 'pending',
    orderTotal,
    codAmount: isCod ? orderTotal : 0,
    baseFee,
    distanceBonus: 0,
    tip,
    payout,
    earning: payout,
    pickedUpAt: row.picked_up_at ? String(row.picked_up_at).slice(11, 16) : '',
    deliveredAt: row.delivered_at ? String(row.delivered_at).slice(11, 16) : '',
    pickupNotes: row.pickup_notes || '',
    proofNote: row.delivery_proof_note || '',
    items: (order.order_items || []).map((item) => ({
      id: item.id,
      name: item.product_name_snapshot || 'Item',
      unit: item.unit_snapshot || '',
      quantity: Number(item.quantity || 1),
    })),
  };
}

export async function registerDeliveryPartnerApi(payload) {
  const res = await apiRequest('/api/delivery/register', {
    method: 'POST',
    body: payload,
    role: 'customer',
  });
  return mapDeliveryPartnerProfileFromApi(res?.data?.deliveryPartner);
}

export async function getDeliveryProfileApi() {
  const res = await apiRequest('/api/delivery/profile', {
    role: 'delivery_partner',
  });
  return mapDeliveryPartnerProfileFromApi(res?.data?.deliveryPartner);
}

export async function updateDeliveryProfileApi(payload) {
  const res = await apiRequest('/api/delivery/profile', {
    method: 'PATCH',
    body: payload,
    role: 'delivery_partner',
  });
  return mapDeliveryPartnerProfileFromApi(res?.data?.deliveryPartner);
}

export async function listDeliveryAssignmentsApi(status = '') {
  const res = await apiRequest(`/api/delivery/assignments${toQueryString({ status })}`, {
    role: 'delivery_partner',
  });
  return (res?.data?.assignments || []).map(mapAssignmentFromApi);
}

export async function respondDeliveryAssignmentApi(assignmentId, action) {
  const res = await apiRequest(`/api/delivery/assignments/${assignmentId}/respond`, {
    method: 'POST',
    body: { action },
    role: 'delivery_partner',
  });
  return res?.data?.assignment;
}

export async function confirmDeliveryPickupApi(assignmentId, pickupNotes = '') {
  const res = await apiRequest(`/api/delivery/assignments/${assignmentId}/pickup`, {
    method: 'POST',
    body: { pickupNotes },
    role: 'delivery_partner',
  });
  return res?.data?.assignment;
}

export async function confirmDeliveryDropApi(
  assignmentId,
  { codCollected = true, deliveryProofNote = '' } = {}
) {
  const res = await apiRequest(`/api/delivery/assignments/${assignmentId}/deliver`, {
    method: 'POST',
    body: { codCollected: Boolean(codCollected), deliveryProofNote },
    role: 'delivery_partner',
  });
  return res?.data?.assignment;
}

export async function getDeliveryEarningsApi({ from = '', to = '' } = {}) {
  const res = await apiRequest(`/api/delivery/earnings${toQueryString({ from, to })}`, {
    role: 'delivery_partner',
  });
  const data = res?.data || {};
  return {
    completedCount: Number(data.completedCount || 0),
    totalEarnings: Number(data.totalEarnings || 0),
    totalTips: Number(data.totalTips || 0),
    deliveries: (data.deliveries || []).map(mapAssignmentFromApi),
  };
}
