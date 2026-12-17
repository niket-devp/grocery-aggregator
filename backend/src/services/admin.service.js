import * as shopRepo from '../repositories/shop.repository.js';
import * as userRepo from '../repositories/user.repository.js';
import * as productRepo from '../repositories/product.repository.js';
import * as orderRepo from '../repositories/order.repository.js';
import * as deliveryRepo from '../repositories/delivery.repository.js';
import * as financeRepo from '../repositories/finance.repository.js';
import AppError from '../utils/AppError.js';

function buildSuffix(seedId = '') {
  const cleaned = String(seedId || '').replace(/[^a-z0-9]/gi, '');
  if (cleaned.length >= 4) {
    return cleaned.slice(-4).toLowerCase();
  }
  return String(Math.floor(1000 + Math.random() * 9000));
}

async function generateUniqueRoleUsername(
  supabaseAdmin,
  { prefix = 'shop', label = 'user', seedId = '', excludeUserId = '' }
) {
  const cleanPrefix =
    String(label || prefix)
      .toLowerCase()
      .replace(/[^a-z0-9]/g, '')
      .slice(0, 10) || prefix;

  for (let attempt = 0; attempt < 6; attempt += 1) {
    const suffix =
      attempt === 0
        ? buildSuffix(seedId)
        : String(Math.floor(1000 + Math.random() * 9000));
    const candidate = `${prefix}_${cleanPrefix}_${suffix}`;
    const taken = await userRepo.findUserByUsername(supabaseAdmin, candidate);
    if (!taken || taken.user_id === excludeUserId) {
      return { username: candidate, suffix };
    }
  }

  const fallbackSuffix = `${Date.now().toString().slice(-4)}`;
  return {
    username: `${prefix}_${cleanPrefix}_${fallbackSuffix}`,
    suffix: fallbackSuffix,
  };
}

async function overrideRequestedUserForRole(
  supabaseAdmin,
  { existingUser, label, seedId = '', address = '', pincode = null, role = 'shopkeeper', prefix = 'shop' }
) {
  const { username, suffix } = await generateUniqueRoleUsername(supabaseAdmin, {
    prefix,
    label,
    seedId,
    excludeUserId: existingUser.user_id,
  });
  const temporaryPassword = `${prefix === 'rider' ? 'Rider' : 'Fresh'}@${suffix}`;

  let existingMeta = {};
  if (typeof supabaseAdmin.auth?.admin?.getUserById === 'function') {
    const { data: authRecord } = await supabaseAdmin.auth.admin.getUserById(existingUser.user_id);
    existingMeta = authRecord?.user?.user_metadata || {};
  }

  const { error: authUpdateErr } = await supabaseAdmin.auth.admin.updateUserById(
    existingUser.user_id,
    {
      password: temporaryPassword,
      user_metadata: {
        ...existingMeta,
        fullname: existingUser.fullname || label,
        username,
        phone: existingUser.phone || '',
        address: existingUser.address || String(address || '').trim(),
        role,
        pincode: existingUser.pincode || pincode || null,
      },
    }
  );

  if (authUpdateErr) {
    throw new AppError(
      authUpdateErr.message || 'Could not update existing user credentials.',
      500,
      'CREDENTIAL_OVERRIDE_FAILED'
    );
  }

  await userRepo.updateUserById(supabaseAdmin, existingUser.user_id, {
    role,
    username,
  });

  return { username, temporaryPassword };
}

async function attachShopDocuments(supabaseAdmin, shops = []) {
  const list = Array.isArray(shops) ? shops : [shops].filter(Boolean);
  if (list.length === 0) return Array.isArray(shops) ? [] : null;
  const shopIds = list.map((s) => s.shop_id).filter(Boolean);
  let docs = [];
  if (shopIds.length > 0) {
    try {
      docs = await shopRepo.listDocuments(supabaseAdmin, {
        type: 'shop',
        ownerIds: shopIds,
      });
    } catch {
      docs = [];
    }
  }
  const byOwner = new Map();
  docs.forEach((doc) => {
    const arr = byOwner.get(doc.documentable_id) || [];
    arr.push(doc);
    byOwner.set(doc.documentable_id, arr);
  });
  const enriched = list.map((shop) => ({
    ...shop,
    documents: byOwner.get(shop.shop_id) || [],
  }));
  return Array.isArray(shops) ? enriched : enriched[0];
}

async function applyShopStatusAndNotify(
  supabaseAdmin,
  adminId,
  existingShop,
  status,
  extraUpdates = {}
) {
  const updated = await shopRepo.updateShopById(supabaseAdmin, existingShop.shop_id, {
    ...extraUpdates,
    status,
    approved_by: status === 'active' ? adminId : null,
    approved_at: status === 'active' ? new Date().toISOString() : null,
  });

  if (!updated.user_id) {
    return updated;
  }

  const existingUser = await userRepo.findUserById(supabaseAdmin, updated.user_id);
  const alreadyHasShopCreds =
    existingUser.role === 'shopkeeper' &&
    String(existingUser.username || '').startsWith('shop_');
  const shouldIssueCredentials =
    status === 'active' && (existingShop.status !== 'active' || !alreadyHasShopCreds);

  if (shouldIssueCredentials) {
    const { username, temporaryPassword } = await overrideRequestedUserForRole(supabaseAdmin, {
      existingUser,
      label: updated.owner_name || existingUser.fullname || updated.shop_name,
      seedId: updated.shop_id,
      address: updated.address,
      pincode: updated.pincode,
      role: 'shopkeeper',
      prefix: 'shop',
    });

    await financeRepo.insertNotification(supabaseAdmin, {
      recipient_user_id: updated.user_id,
      type: 'shopkeeper_credentials',
      title: `Shop Approved — ${updated.shop_name}`,
      message: `Your shop (${updated.shop_name}) has been approved by Admin. Sign in at /shopkeeper/login using Username: ${username} and Password: ${temporaryPassword}.`,
      metadata: {
        shop_id: updated.shop_id,
        shop_name: updated.shop_name,
        status: 'active',
        previous_status: existingShop.status,
        username,
        temporaryPassword,
        login_route: '/shopkeeper/login',
      },
    });
  } else if (status !== existingShop.status) {
    await financeRepo.insertNotification(supabaseAdmin, {
      recipient_user_id: updated.user_id,
      type: 'shop_status_update',
      title: `Shop Status Updated — ${updated.shop_name}`,
      message: `Your store (${updated.shop_name}) status has been changed from "${existingShop.status}" to "${status}" by Admin.`,
      metadata: {
        shop_id: updated.shop_id,
        shop_name: updated.shop_name,
        status,
        previous_status: existingShop.status,
      },
    });
  }

  return attachShopDocuments(supabaseAdmin, updated);
}

async function ensureAuthUserForRole(
  supabaseAdmin,
  { email, fullname, phone, address = '', pincode = '', password = '', role = 'customer', prefix = 'user' }
) {
  const cleanEmail = String(email).trim().toLowerCase();
  const cleanPhone = String(phone).replace(/\D/g, '').slice(-10);
  const existing = await userRepo.findUserByIdentifier(supabaseAdmin, cleanEmail);

  if (existing) {
    if (role !== 'customer' && existing.role !== 'admin') {
      await userRepo.updateUserById(supabaseAdmin, existing.user_id, { role });
    }
    return { userId: existing.user_id, username: existing.username || '', tempPassword: null };
  }

  const cleanPrefix =
    String(fullname || prefix)
      .toLowerCase()
      .replace(/[^a-z0-9]/g, '')
      .slice(0, 10) || prefix;
  const suffix = Date.now().toString().slice(-4);
  const username = `${prefix}_${cleanPrefix}_${suffix}`;
  const generatedPassword = password || `Fresh@${suffix}`;

  const { data: createdAuth, error: authError } = await supabaseAdmin.auth.admin.createUser({
    email: cleanEmail,
    password: generatedPassword,
    email_confirm: true,
    user_metadata: {
      fullname: String(fullname).trim(),
      username,
      phone: cleanPhone,
      address: String(address || '').trim(),
      role,
      pincode: pincode ? String(pincode).trim() : null,
    },
  });

  if (authError || !createdAuth?.user) {
    throw new AppError(
      authError?.message || 'Could not provision account for user.',
      400,
      'USER_CREATE_FAILED'
    );
  }

  return { userId: createdAuth.user.id, username, tempPassword: password ? null : generatedPassword };
}

export async function getShopkeepers(supabaseAdmin, status = '') {
  const shops = await shopRepo.listAllShops(supabaseAdmin, status);
  return attachShopDocuments(supabaseAdmin, shops);
}

export async function createShopkeeper(supabaseAdmin, adminId, body) {
  const status = body.status || 'active';
  const cleanEmail = String(body.email).trim().toLowerCase();
  const cleanPhone = String(body.phone).replace(/\D/g, '').slice(-10);

  const { userId, username, tempPassword } = await ensureAuthUserForRole(supabaseAdmin, {
    email: cleanEmail,
    fullname: body.ownerName,
    phone: cleanPhone,
    address: body.address,
    pincode: body.pincode,
    password: body.password || '',
    role: status === 'active' ? 'shopkeeper' : 'customer',
    prefix: 'shop',
  });

  const shop = await shopRepo.insertShop(supabaseAdmin, {
    user_id: userId,
    shop_name: String(body.shopName).trim(),
    owner_name: String(body.ownerName).trim(),
    email: cleanEmail,
    phone: cleanPhone,
    gst_number: body.gstNumber ? String(body.gstNumber).trim().toUpperCase() : null,
    fssai_licence: String(body.fssaiLicence || '').trim(),
    address: String(body.address).trim(),
    city: String(body.city).trim(),
    pincode: String(body.pincode).trim(),
    status,
    approved_by: status === 'active' ? adminId : null,
    approved_at: status === 'active' ? new Date().toISOString() : null,
  });

  if (status === 'active') {
    await financeRepo.insertNotification(supabaseAdmin, {
      recipient_user_id: userId,
      type: tempPassword ? 'shopkeeper_credentials' : 'shop_status_update',
      title: `Shop Approved — ${shop.shop_name}`,
      message: tempPassword
        ? `Your shop (${shop.shop_name}) has been approved by Admin. Sign in at /shopkeeper/login using Username: ${username} and Password: ${tempPassword}.`
        : `Your store (${shop.shop_name}) is now active on FreshCart.`,
      metadata: {
        shop_id: shop.shop_id,
        shop_name: shop.shop_name,
        status: 'active',
        ...(tempPassword ? { username, temporaryPassword: tempPassword, login_route: '/shopkeeper/login' } : {}),
      },
    });
  }

  return { shopkeeper: await attachShopDocuments(supabaseAdmin, shop), tempPassword };
}

export async function updateShopkeeper(supabaseAdmin, adminId, shopId, body) {
  const existingShop = await shopRepo.findShopById(supabaseAdmin, shopId);
  const updates = {};
  if (body.shopName !== undefined) updates.shop_name = String(body.shopName).trim();
  if (body.ownerName !== undefined) updates.owner_name = String(body.ownerName).trim();
  if (body.email !== undefined) updates.email = String(body.email).trim().toLowerCase();
  if (body.phone !== undefined) updates.phone = String(body.phone).replace(/\D/g, '').slice(-10);
  if (body.gstNumber !== undefined) {
    updates.gst_number = body.gstNumber ? String(body.gstNumber).trim().toUpperCase() : null;
  }
  if (body.fssaiLicence !== undefined) updates.fssai_licence = String(body.fssaiLicence || '').trim();
  if (body.address !== undefined) updates.address = String(body.address).trim();
  if (body.city !== undefined) updates.city = String(body.city).trim();
  if (body.pincode !== undefined) updates.pincode = String(body.pincode).trim();

  if (body.status !== undefined) {
    return applyShopStatusAndNotify(supabaseAdmin, adminId, existingShop, body.status, updates);
  }

  const updated = await shopRepo.updateShopById(supabaseAdmin, shopId, updates);
  return attachShopDocuments(supabaseAdmin, updated);
}

export async function setShopkeeperStatus(supabaseAdmin, adminId, shopId, status) {
  const existingShop = await shopRepo.findShopById(supabaseAdmin, shopId);
  return applyShopStatusAndNotify(supabaseAdmin, adminId, existingShop, status);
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

export async function verifyDocument(supabaseAdmin, adminId, docId, body) {
  return shopRepo.updateDocumentVerification(supabaseAdmin, docId, {
    verification_status: body.status || body.verificationStatus,
    rejection_note: body.rejectionNote || '',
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

export async function deletePincodeRule(supabaseAdmin, productId, pincode) {
  await productRepo.deletePincodeRule(supabaseAdmin, productId, pincode);
  return { deleted: true };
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

  return attachShopDocuments(supabaseAdmin, updated);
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

export async function createDeliveryPartner(supabaseAdmin, adminId, body) {
  const status = body.status || 'active';
  const cleanEmail = String(body.email).trim().toLowerCase();
  const cleanPhone = String(body.phone).replace(/\D/g, '').slice(-10);

  const { userId, tempPassword } = await ensureAuthUserForRole(supabaseAdmin, {
    email: cleanEmail,
    fullname: body.name,
    phone: cleanPhone,
    address: body.address || body.city,
    pincode: body.pincode,
    password: body.password || '',
    role: status === 'active' ? 'delivery_partner' : 'customer',
    prefix: 'rider',
  });

  const deliveryPartner = await deliveryRepo.insertDeliveryPartner(supabaseAdmin, {
    user_id: userId,
    name: String(body.name).trim(),
    phone: cleanPhone,
    city: String(body.city).trim(),
    pincode: String(body.pincode).trim(),
    vehicle_type: String(body.vehicleType || 'EV Scooter').trim(),
    vehicle_number: body.vehicleNumber ? String(body.vehicleNumber).trim().toUpperCase() : null,
    license_number: body.licenseNumber ? String(body.licenseNumber).trim().toUpperCase() : null,
    status,
    approved_by: status === 'active' ? adminId : null,
    approved_at: status === 'active' ? new Date().toISOString() : null,
  });

  return { deliveryPartner, tempPassword };
}

export async function updateDeliveryPartner(supabaseAdmin, adminId, partnerId, body) {
  const updates = {};
  if (body.name !== undefined) updates.name = String(body.name).trim();
  if (body.phone !== undefined) updates.phone = String(body.phone).replace(/\D/g, '').slice(-10);
  if (body.city !== undefined) updates.city = String(body.city).trim();
  if (body.pincode !== undefined) updates.pincode = String(body.pincode).trim();
  if (body.vehicleType !== undefined) updates.vehicle_type = String(body.vehicleType).trim();
  if (body.vehicleNumber !== undefined) {
    updates.vehicle_number = body.vehicleNumber ? String(body.vehicleNumber).trim().toUpperCase() : null;
  }
  if (body.licenseNumber !== undefined) {
    updates.license_number = body.licenseNumber ? String(body.licenseNumber).trim().toUpperCase() : null;
  }
  if (body.status !== undefined) {
    updates.status = body.status;
    updates.approved_by = body.status === 'active' ? adminId : null;
    updates.approved_at = body.status === 'active' ? new Date().toISOString() : null;
  }

  const updated = await deliveryRepo.updateDeliveryPartnerById(supabaseAdmin, partnerId, updates);
  if (body.status === 'active' && updated.user_id) {
    await userRepo.updateUserById(supabaseAdmin, updated.user_id, { role: 'delivery_partner' });
  }
  return attachShopDocuments(supabaseAdmin, updated);
}

export async function removeDeliveryPartner(supabaseAdmin, partnerId) {
  await deliveryRepo.deleteDeliveryPartnerById(supabaseAdmin, partnerId);
  return { deleted: true };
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

  return attachShopDocuments(supabaseAdmin, updated);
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
        deliveryEarnings: 0,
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
    row.deliveryEarnings += Number(order.delivery_payout_amount || 0);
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
