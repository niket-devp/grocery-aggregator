import * as shopRepo from '../repositories/shop.repository.js';
import * as userRepo from '../repositories/user.repository.js';
import * as productRepo from '../repositories/product.repository.js';
import * as orderRepo from '../repositories/order.repository.js';
import * as deliveryRepo from '../repositories/delivery.repository.js';
import * as financeRepo from '../repositories/finance.repository.js';

export async function getShopkeepers(supabaseAdmin, status = '') {
  return shopRepo.listAllShops(supabaseAdmin, status);
}

export async function setShopkeeperStatus(supabaseAdmin, adminId, shopId, status) {
  const updated = await shopRepo.updateShopById(supabaseAdmin, shopId, {
    status,
    approved_by: status === 'active' ? adminId : null,
    approved_at: status === 'active' ? new Date().toISOString() : null,
  });

  if (updated.user_id) {
    if (status === 'active') {
      await userRepo.updateUserById(supabaseAdmin, updated.user_id, { role: 'shopkeeper' });
    }
    await financeRepo.insertNotification(supabaseAdmin, {
      recipient_user_id: updated.user_id,
      type: 'shop_status_update',
      title: `Shop Status Updated — ${updated.shop_name}`,
      message: `Your store (${updated.shop_name}) is now marked "${status}" by Admin.`,
      metadata: { shop_id: updated.shop_id, status },
    });
  }

  return updated;
}

export async function removeShopkeeper(supabaseAdmin, shopId) {
  await shopRepo.deleteShopById(supabaseAdmin, shopId);
  return { deleted: true };
}

export async function getCustomers(supabaseAdmin) {
  return userRepo.listCustomersWithStats(supabaseAdmin);
}

export async function setCustomerAccountStatus(supabaseAdmin, userId, isActive) {
  return userRepo.updateUserById(supabaseAdmin, userId, { is_active: Boolean(isActive) });
}

export async function getDocuments(supabaseAdmin, filters) {
  return shopRepo.listDocuments(supabaseAdmin, filters);
}

export async function verifyDocument(supabaseAdmin, adminId, docId, { verificationStatus, rejectionNote = '' }) {
  return shopRepo.updateDocumentVerification(supabaseAdmin, docId, {
    verification_status: verificationStatus,
    rejection_note: rejectionNote,
    verified_by: adminId,
    verified_at: new Date().toISOString(),
  });
}

export async function getMasterCatalog(supabaseAdmin) {
  const [categories, products] = await Promise.all([
    productRepo.listCategories(supabaseAdmin),
    productRepo.listMasterProducts(supabaseAdmin),
  ]);
  return { categories, products };
}

export async function createMasterProduct(supabaseAdmin, body) {
  return productRepo.insertMasterProduct(supabaseAdmin, {
    category_id: body.categoryId,
    name: String(body.name).trim(),
    unit: String(body.unit || '1 kg').trim(),
    mrp: Number(body.mrp),
    threshold: Number(body.threshold ?? 5),
    description: String(body.description || '').trim(),
    image_url: String(body.imageUrl || '').trim(),
  });
}

export async function updateMasterProduct(supabaseAdmin, productId, body) {
  const updates = {};
  if (body.categoryId !== undefined) updates.category_id = body.categoryId;
  if (body.name !== undefined) updates.name = String(body.name).trim();
  if (body.unit !== undefined) updates.unit = String(body.unit).trim();
  if (body.mrp !== undefined) updates.mrp = Number(body.mrp);
  if (body.threshold !== undefined) updates.threshold = Number(body.threshold);
  if (body.description !== undefined) updates.description = String(body.description).trim();
  if (body.imageUrl !== undefined) updates.image_url = String(body.imageUrl).trim();
  if (body.status !== undefined) updates.status = body.status;
  return productRepo.updateMasterProduct(supabaseAdmin, productId, updates);
}

export async function removeMasterProduct(supabaseAdmin, productId) {
  await productRepo.deleteMasterProduct(supabaseAdmin, productId);
  return { deleted: true };
}

export async function setPincodeRule(supabaseAdmin, productId, { pincode, accessType }) {
  return productRepo.upsertPincodeRule(supabaseAdmin, {
    master_products_id: productId,
    pincode: String(pincode).trim(),
    access_type: accessType,
  });
}

export async function getPincodeNeighbors(supabaseAdmin, sourcePincode = '') {
  return productRepo.listPincodeNeighbors(supabaseAdmin, sourcePincode);
}

export async function savePincodeNeighbor(supabaseAdmin, body) {
  return productRepo.upsertPincodeNeighbor(supabaseAdmin, {
    source_pincode: String(body.sourcePincode).trim(),
    nearest_pincode: String(body.nearestPincode).trim(),
    distance_km: Number(body.distanceKm || 2.5),
    priority_rank: Number(body.priorityRank || 1),
    is_active: body.isActive !== undefined ? Boolean(body.isActive) : true,
  });
}

export async function removePincodeNeighbor(supabaseAdmin, id) {
  await productRepo.deletePincodeNeighbor(supabaseAdmin, id);
  return { deleted: true };
}

export async function getPermissionsAndRequests(supabaseAdmin) {
  const [permissions, productRequests] = await Promise.all([
    productRepo.listShopPermissions(supabaseAdmin),
    productRepo.listProductRequests(supabaseAdmin),
  ]);
  return { permissions, productRequests };
}

export async function resolvePermission(supabaseAdmin, adminId, id, status) {
  return productRepo.updateShopPermission(supabaseAdmin, id, {
    status,
    reviewed_by: adminId,
    reviewed_at: new Date().toISOString(),
  });
}

export async function resolveProductRequest(supabaseAdmin, adminId, id, status) {
  const updated = await productRepo.updateProductRequest(supabaseAdmin, id, {
    status,
    reviewed_by: adminId,
    reviewed_at: new Date().toISOString(),
  });

  if (status === 'approved') {
    let master = await productRepo.findMasterProductByName(supabaseAdmin, updated.product_name);
    if (!master) {
      master = await productRepo.insertMasterProduct(supabaseAdmin, {
        category_id: updated.category_id,
        name: updated.product_name,
        unit: updated.unit_label,
        mrp: Number(updated.proposed_mrp),
        description: updated.notes || '',
        image_url: updated.image_url || '',
        status: 'active',
      });
    }

    await productRepo.upsertShopPermission(supabaseAdmin, {
      shop_id: updated.shop_id,
      master_product_id: master.master_products_id,
      status: 'approved',
      reviewed_by: adminId,
      reviewed_at: new Date().toISOString(),
    });
  }

  return updated;
}

export async function getShopStockMonitor(supabaseAdmin, { shopId = '', lowStockOnly = false } = {}) {
  const rows = await productRepo.listShopProducts(supabaseAdmin, shopId || null);
  const enriched = rows.map((row) => {
    const threshold = row.master_products?.threshold ?? row.min_stock ?? 5;
    return {
      ...row,
      threshold,
      isLowStock: row.stock <= threshold,
    };
  });
  return lowStockOnly ? enriched.filter((r) => r.isLowStock) : enriched;
}

export async function sendLowStockAlert(supabaseAdmin, { shopId, productName, stock, threshold }) {
  const shop = await shopRepo.findShopById(supabaseAdmin, shopId);
  return financeRepo.insertNotification(supabaseAdmin, {
    recipient_user_id: shop.user_id,
    type: 'low_stock_alert',
    title: `Low-Stock Alert — ${productName}`,
    message: `${productName} has ${stock} units remaining (threshold: ${threshold}). Please restock promptly.`,
    metadata: { shop_id: shopId, productName, stock, threshold },
  });
}

export async function getOrders(supabaseAdmin, filters) {
  return orderRepo.listAllOrdersAdmin(supabaseAdmin, filters);
}

export async function reassignOrderToShop(supabaseAdmin, orderId, { newShopId, reason = 'Reassigned by Admin' }) {
  return orderRepo.updateOrderById(supabaseAdmin, orderId, {
    shop_id: newShopId,
    status: 'placed',
    rejection_reason: reason,
  });
}

export async function assignDeliveryPartner(supabaseAdmin, orderId, { deliveryPartnerId, baseFee = 35 }) {
  const assignment = await deliveryRepo.insertDeliveryAssignment(supabaseAdmin, {
    order_id: orderId,
    delivery_partner_id: deliveryPartnerId,
    assignment_status: 'assigned',
    base_fee: Number(baseFee),
    total_payout: Number(baseFee),
  });
  await orderRepo.updateOrderById(supabaseAdmin, orderId, { status: 'assigned' });
  return assignment;
}

export async function getDeliveryPartners(supabaseAdmin, status = '') {
  return deliveryRepo.listDeliveryPartners(supabaseAdmin, status);
}

export async function setDeliveryPartnerStatus(supabaseAdmin, adminId, partnerId, status) {
  const updated = await deliveryRepo.updateDeliveryPartnerById(supabaseAdmin, partnerId, {
    status,
    approved_by: status === 'active' ? adminId : null,
    approved_at: status === 'active' ? new Date().toISOString() : null,
  });

  if (updated.user_id) {
    if (status === 'active') {
      await userRepo.updateUserById(supabaseAdmin, updated.user_id, { role: 'delivery_partner' });
    }
    await financeRepo.insertNotification(supabaseAdmin, {
      recipient_user_id: updated.user_id,
      type: 'delivery_status_update',
      title: `Delivery Partner Status — ${status}`,
      message: `Your delivery partner account status was updated to "${status}" by Admin.`,
      metadata: { partner_id: updated.id, status },
    });
  }

  return updated;
}

export async function getMargins(supabaseAdmin) {
  return financeRepo.listMargins(supabaseAdmin);
}

export async function saveMargin(supabaseAdmin, body) {
  return financeRepo.upsertMargin(supabaseAdmin, {
    category_id: body.categoryId || null,
    platform_percent: Number(body.platformPercent),
    shopkeeper_percent: Number(body.shopkeeperPercent),
    delivery_percent: Number(body.deliveryPercent),
  });
}

export async function getRevenueReport(supabaseAdmin, { from = '', to = '', shopId = '' } = {}) {
  const orders = await orderRepo.listAllOrdersAdmin(supabaseAdmin, { shopId });
  const filtered = orders.filter((order) => {
    const day = order.created_at.slice(0, 10);
    if (from && day < from) return false;
    if (to && day > to) return false;
    return true;
  });

  const byShop = new Map();
  filtered.forEach((order) => {
    const key = order.shop_id;
    if (!byShop.has(key)) {
      byShop.set(key, {
        shopId: key,
        shopName: order.shops?.shop_name || 'Shop',
        totalOrders: 0,
        cancelledOrders: 0,
        returnedOrders: 0,
        grossSales: 0,
        platformCommission: 0,
        shopkeeperEarnings: 0,
        pendingSettlements: 0,
        paidSettlements: 0,
      });
    }
    const row = byShop.get(key);
    row.totalOrders += 1;
    if (order.status === 'cancelled' || order.status === 'rejected') row.cancelledOrders += 1;
    if (order.status.startsWith('return')) row.returnedOrders += 1;
    row.grossSales += Number(order.total_amount || 0);
    row.platformCommission += Number(order.platform_margin_amount || 0);
    row.shopkeeperEarnings += Number(order.shopkeeper_payout_amount || 0);
    if (order.settlement_status === 'paid') {
      row.paidSettlements += Number(order.shopkeeper_payout_amount || 0);
    } else {
      row.pendingSettlements += Number(order.shopkeeper_payout_amount || 0);
    }
  });

  return Array.from(byShop.values());
}

export async function markSettlementPaid(supabaseAdmin, orderId) {
  return orderRepo.updateOrderById(supabaseAdmin, orderId, { settlement_status: 'paid' });
}
