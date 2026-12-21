import * as shopRepo from '../repositories/shop.repository.js';
import * as productRepo from '../repositories/product.repository.js';
import * as orderRepo from '../repositories/order.repository.js';
import * as deliveryRepo from '../repositories/delivery.repository.js';
import * as financeRepo from '../repositories/finance.repository.js';
import { DEFAULT_BASE_DELIVERY_PAYOUT } from '../constants/orders.js';
import AppError from '../utils/AppError.js';

const CLAIMED_ASSIGNMENT_STATUSES = new Set([
  'assigned',
  'picked_up',
  'out_for_delivery',
  'completed',
]);

const SHOPKEEPER_ALLOWED_STATUSES = ['preparing', 'ready_for_pickup', 'packed'];

const SHOPKEEPER_LOCKED_ORDER_STATUSES = new Set([
  'picked_up',
  'out_for_delivery',
  'delivered',
  'cancelled',
  'rejected',
]);

async function broadcastOrderToDeliveryPartners(supabaseAdmin, shop, shopOrder) {
  const existingAssignments = await deliveryRepo.listAssignmentsForOrder(
    supabaseAdmin,
    shopOrder.order_id
  );
  const alreadyClaimed = (existingAssignments || []).some((a) =>
    CLAIMED_ASSIGNMENT_STATUSES.has(a.assignment_status)
  );
  if (alreadyClaimed) {
    return [];
  }

  const existingPartnerIds = new Set(
    (existingAssignments || []).map((a) => a.delivery_partner_id)
  );
  const activePartners = await deliveryRepo.listActiveDeliveryPartners(supabaseAdmin);
  const eligiblePartners = (activePartners || []).filter(
    (partner) => !existingPartnerIds.has(partner.id)
  );

  if (eligiblePartners.length === 0) {
    return [];
  }

  const assignmentPayloads = eligiblePartners.map((partner) => ({
    order_id: shopOrder.order_id,
    shop_order_id: shopOrder.id,
    delivery_partner_id: partner.id,
    assignment_status: 'pending_acceptance',
    base_fee: DEFAULT_BASE_DELIVERY_PAYOUT,
    total_payout: DEFAULT_BASE_DELIVERY_PAYOUT,
  }));

  const insertedAssignments = await deliveryRepo.insertDeliveryAssignments(
    supabaseAdmin,
    assignmentPayloads
  );

  const insertedPartnerIds = new Set(
    (insertedAssignments || []).map((a) => a.delivery_partner_id)
  );
  const notificationPayloads = eligiblePartners
    .filter((partner) => insertedPartnerIds.has(partner.id) && partner.user_id)
    .map((partner) => ({
      recipient_user_id: partner.user_id,
      type: 'delivery_request',
      title: `New Delivery Request — ${shop.shop_name}`,
      message: `Order packed and ready for pickup at ${shop.address} (${shop.pincode}).`,
      metadata: { order_id: shopOrder.order_id, shop_order_id: shopOrder.id },
    }));

  if (notificationPayloads.length > 0) {
    await financeRepo.insertNotifications(supabaseAdmin, notificationPayloads);
  }

  return insertedAssignments || [];
}

async function getOwnedShopOrThrow(supabaseAdmin, userId) {
  const shop = await shopRepo.findShopByUserId(supabaseAdmin, userId);
  if (!shop) {
    throw new AppError('Shop profile not found for this user.', 404, 'SHOP_NOT_FOUND');
  }
  return shop;
}

export async function registerShop(supabaseAdmin, user, body) {
  const existing = await shopRepo.findShopByUserId(supabaseAdmin, user.user_id);
  const payload = {
    shop_name: String(body.shopName).trim(),
    owner_name: String(body.ownerName || user.fullname).trim(),
    email: body.email || user.email,
    phone: String(body.phone || user.phone).replace(/\D/g, '').slice(-10),
    gst_number: body.gstNumber ? String(body.gstNumber).trim().toUpperCase() : null,
    fssai_licence: String(body.fssaiLicence || '').trim(),
    address: String(body.address).trim(),
    city: String(body.city).trim(),
    pincode: String(body.pincode).trim(),
    opening_hours: body.openingHours || null,
    status: existing?.status === 'active' ? 'active' : 'pending',
  };

  const shop = existing
    ? await shopRepo.updateShopById(supabaseAdmin, existing.shop_id, payload)
    : await shopRepo.insertShop(supabaseAdmin, {
        user_id: user.user_id,
        ...payload,
      });

  if (Array.isArray(body.documents) && body.documents.length > 0) {
    await shopRepo.upsertDocuments(
      supabaseAdmin,
      body.documents.map((doc) => ({
        documentable_id: shop.shop_id,
        documentable_type: 'shop',
        document_type: doc.documentType,
        document_number: doc.documentNumber || null,
        file_name: doc.fileName,
        file_url: doc.fileUrl,
      }))
    );
  }

  return shop;
}

export async function getMyApplication(supabaseAdmin, userId) {
  return shopRepo.findShopByUserId(supabaseAdmin, userId);
}

export async function getShopProfile(supabaseAdmin, userId) {
  return getOwnedShopOrThrow(supabaseAdmin, userId);
}

export async function updateShopProfile(supabaseAdmin, userId, body) {
  const shop = await getOwnedShopOrThrow(supabaseAdmin, userId);
  const updates = {};
  if (body.shopName !== undefined) updates.shop_name = String(body.shopName).trim();
  if (body.ownerName !== undefined) updates.owner_name = String(body.ownerName).trim();
  if (body.phone !== undefined) updates.phone = String(body.phone).replace(/\D/g, '').slice(-10);
  if (body.gstNumber !== undefined) {
    updates.gst_number = body.gstNumber ? String(body.gstNumber).trim().toUpperCase() : null;
  }
  if (body.fssaiLicence !== undefined) updates.fssai_licence = String(body.fssaiLicence || '').trim();
  if (body.address !== undefined) updates.address = String(body.address).trim();
  if (body.city !== undefined) updates.city = String(body.city).trim();
  if (body.pincode !== undefined) updates.pincode = String(body.pincode).trim();
  if (body.openingHours !== undefined) updates.opening_hours = body.openingHours;
  if (body.isAcceptingOrders !== undefined) {
    updates.is_accepting_orders = Boolean(body.isAcceptingOrders);
  }
  const updated =
    Object.keys(updates).length > 0
      ? await shopRepo.updateShopById(supabaseAdmin, shop.shop_id, updates)
      : shop;

  if (Array.isArray(body.documents) && body.documents.length > 0) {
    await shopRepo.upsertDocuments(
      supabaseAdmin,
      body.documents.map((doc) => ({
        documentable_id: shop.shop_id,
        documentable_type: 'shop',
        document_type: doc.documentType,
        document_number: doc.documentNumber || null,
        file_name: doc.fileName,
        file_url: doc.fileUrl,
      }))
    );
  }

  return updated;
}

export async function getCommonCatalog(supabaseAdmin, userId) {
  const shop = await getOwnedShopOrThrow(supabaseAdmin, userId);
  const [categories, products, permissions] = await Promise.all([
    productRepo.listCategories(supabaseAdmin),
    productRepo.listMasterProducts(supabaseAdmin),
    productRepo.listShopPermissions(supabaseAdmin, shop.shop_id),
  ]);
  return { categories, products, permissions };
}

export async function listMyProductRequests(supabaseAdmin, userId) {
  const shop = await getOwnedShopOrThrow(supabaseAdmin, userId);
  return productRepo.listProductRequests(supabaseAdmin, shop.shop_id);
}

export async function requestSellingPermission(supabaseAdmin, userId, masterProductId) {
  const shop = await getOwnedShopOrThrow(supabaseAdmin, userId);
  return productRepo.upsertShopPermission(supabaseAdmin, {
    shop_id: shop.shop_id,
    master_product_id: masterProductId,
    status: 'pending',
  });
}

export async function requestNewProduct(supabaseAdmin, userId, body) {
  const shop = await getOwnedShopOrThrow(supabaseAdmin, userId);
  return productRepo.insertProductRequest(supabaseAdmin, {
    shop_id: shop.shop_id,
    product_name: String(body.productName).trim(),
    category_id: body.categoryId,
    unit_label: String(body.unitLabel).trim(),
    proposed_mrp: Number(body.proposedMrp),
    proposed_discount: Number(body.proposedDiscount || 0),
    image_url: body.imageUrl || null,
    notes: String(body.notes || '').trim(),
  });
}

export async function listMyProducts(supabaseAdmin, userId) {
  const shop = await getOwnedShopOrThrow(supabaseAdmin, userId);
  return productRepo.listShopProducts(supabaseAdmin, shop.shop_id);
}

export async function addMyProduct(supabaseAdmin, userId, body) {
  const shop = await getOwnedShopOrThrow(supabaseAdmin, userId);
  return productRepo.insertShopProduct(supabaseAdmin, {
    shop_id: shop.shop_id,
    master_products_id: body.masterProductsId,
    quantity: String(body.quantity).trim(),
    mrp: Number(body.mrp),
    discount: Number(body.discount || 0),
    stock: Number(body.stock || 0),
    min_stock: Number(body.minStock ?? 5),
    is_active: body.isActive !== undefined ? Boolean(body.isActive) : true,
  });
}

export async function updateMyProduct(supabaseAdmin, userId, shopProductId, body) {
  const shop = await getOwnedShopOrThrow(supabaseAdmin, userId);
  const updates = {};
  if (body.quantity !== undefined) updates.quantity = String(body.quantity).trim();
  if (body.mrp !== undefined) updates.mrp = Number(body.mrp);
  if (body.discount !== undefined) updates.discount = Number(body.discount);
  if (body.stock !== undefined) updates.stock = Number(body.stock);
  if (body.minStock !== undefined) updates.min_stock = Number(body.minStock);
  if (body.isActive !== undefined) updates.is_active = Boolean(body.isActive);

  return productRepo.updateShopProduct(supabaseAdmin, shopProductId, shop.shop_id, updates);
}

export async function deleteMyProduct(supabaseAdmin, userId, shopProductId) {
  const shop = await getOwnedShopOrThrow(supabaseAdmin, userId);
  await productRepo.deleteShopProduct(supabaseAdmin, shopProductId, shop.shop_id);
  return { deleted: true };
}

export async function getShopOrders(supabaseAdmin, userId, tab = '') {
  const shop = await getOwnedShopOrThrow(supabaseAdmin, userId);
  if (tab === 'returned') {
    return orderRepo.listReturnsForShop(supabaseAdmin, shop.shop_id);
  }
  const rows = await orderRepo.listShopOrdersForShop(supabaseAdmin, shop.shop_id);
  if (tab === 'new') return rows.filter((o) => o.status === 'placed');
  if (tab === 'active') {
    return rows.filter((o) =>
      ['accepted', 'preparing', 'ready_for_pickup', 'assigned', 'packed', 'picked_up', 'out_for_delivery'].includes(o.status)
    );
  }
  if (tab === 'completed') return rows.filter((o) => o.status === 'delivered');
  return rows;
}

export async function acceptOrder(supabaseAdmin, userId, shopOrderId) {
  const shop = await getOwnedShopOrThrow(supabaseAdmin, userId);
  const existing = await orderRepo.findShopOrderById(supabaseAdmin, shopOrderId);
  if (existing.shop_id !== shop.shop_id) {
    throw new AppError('Order does not belong to your shop.', 403, 'FORBIDDEN');
  }

  const accepted = await orderRepo.acceptShopOrderRpc(supabaseAdmin, shopOrderId);
  return accepted;
}

export async function rejectOrder(supabaseAdmin, userId, shopOrderId, reason = 'Rejected by shopkeeper') {
  const shop = await getOwnedShopOrThrow(supabaseAdmin, userId);
  const existing = await orderRepo.findShopOrderById(supabaseAdmin, shopOrderId);
  if (existing.shop_id !== shop.shop_id) {
    throw new AppError('Order does not belong to your shop.', 403, 'FORBIDDEN');
  }
  if (existing.status !== 'placed') {
    throw new AppError('Only placed orders can be rejected.', 422, 'INVALID_TRANSITION');
  }
  const updated = await orderRepo.updateShopOrderById(supabaseAdmin, shopOrderId, { status: 'rejected' });
  await orderRepo.updateOrderById(supabaseAdmin, existing.order_id, {
    status: 'rejected',
    rejection_reason: reason,
  });
  return updated;
}

export async function updateShopOrderStatus(supabaseAdmin, userId, shopOrderId, nextStatus) {
  if (nextStatus === 'picked_up') {
    throw new AppError(
      'Shopkeepers cannot confirm pickup. Only the delivery partner can confirm pickup.',
      403,
      'PICKUP_CONFIRMATION_FORBIDDEN'
    );
  }
  if (!SHOPKEEPER_ALLOWED_STATUSES.includes(nextStatus)) {
    throw new AppError(
      'Status must be preparing, ready_for_pickup, or packed.',
      400,
      'INVALID_STATUS'
    );
  }
  const shop = await getOwnedShopOrThrow(supabaseAdmin, userId);
  const existing = await orderRepo.findShopOrderById(supabaseAdmin, shopOrderId);
  if (existing.shop_id !== shop.shop_id) {
    throw new AppError('Order does not belong to your shop.', 403, 'FORBIDDEN');
  }
  if (SHOPKEEPER_LOCKED_ORDER_STATUSES.has(existing.status)) {
    throw new AppError(
      `Cannot change order status from ${existing.status} to ${nextStatus}.`,
      422,
      'INVALID_TRANSITION'
    );
  }

  const updated = await orderRepo.updateShopOrderById(supabaseAdmin, shopOrderId, { status: nextStatus });
  await orderRepo.updateOrderById(supabaseAdmin, existing.order_id, { status: nextStatus });

  if (nextStatus === 'packed' && existing.status !== 'packed') {
    await broadcastOrderToDeliveryPartners(supabaseAdmin, shop, updated);
  }

  return updated;
}

export async function receiveReturnedOrder(supabaseAdmin, userId, returnId) {
  const shop = await getOwnedShopOrThrow(supabaseAdmin, userId);
  const existing = await orderRepo.findReturnById(supabaseAdmin, returnId);

  if (existing.orders?.shop_id !== shop.shop_id) {
    throw new AppError('Return request does not belong to your shop.', 403, 'FORBIDDEN');
  }
  if (existing.restocked) {
    throw new AppError('Returned items have already been restocked.', 409, 'ALREADY_RESTOCKED');
  }

  const allItems = existing.orders?.order_items || [];
  const itemsToRestock = existing.order_item_id
    ? allItems.filter((item) => item.id === existing.order_item_id)
    : allItems;

  for (const item of itemsToRestock) {
    if (item.shop_product_id && item.quantity > 0) {
      await productRepo.incrementShopProductStock(supabaseAdmin, item.shop_product_id, item.quantity);
    }
  }

  const updated = await orderRepo.updateReturnReplacement(supabaseAdmin, returnId, {
    status: 'completed',
    restocked: true,
    resolved_at: new Date().toISOString(),
  });

  await orderRepo.updateOrderById(supabaseAdmin, existing.order_id, {
    status: existing.request_type === 'return' ? 'returned' : 'replaced',
  });

  return updated;
}

export async function getSalesReport(supabaseAdmin, userId, { from = '', to = '' } = {}) {
  const shop = await getOwnedShopOrThrow(supabaseAdmin, userId);
  const orders = await orderRepo.listShopOrdersForShop(supabaseAdmin, shop.shop_id);
  return orders.filter((o) => {
    const day = o.created_at.slice(0, 10);
    if (from && day < from) return false;
    if (to && day > to) return false;
    return true;
  });
}
