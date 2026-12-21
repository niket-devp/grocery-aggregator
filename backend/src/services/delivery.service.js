import * as deliveryRepo from '../repositories/delivery.repository.js';
import * as shopRepo from '../repositories/shop.repository.js';
import * as orderRepo from '../repositories/order.repository.js';
import AppError from '../utils/AppError.js';

async function getPartnerOrThrow(supabaseAdmin, userId) {
  const partner = await deliveryRepo.findPartnerByUserId(supabaseAdmin, userId);
  if (!partner) {
    throw new AppError('Delivery partner profile not found.', 404, 'PARTNER_NOT_FOUND');
  }
  return partner;
}

export async function registerPartner(supabaseAdmin, user, body) {
  const partner = await deliveryRepo.insertDeliveryPartner(supabaseAdmin, {
    user_id: user.user_id,
    name: String(body.name || user.fullname).trim(),
    phone: String(body.phone || user.phone).replace(/\D/g, '').slice(-10),
    city: String(body.city).trim(),
    pincode: String(body.pincode).trim(),
    vehicle_type: String(body.vehicleType).trim(),
    vehicle_number: String(body.vehicleNumber).trim().toUpperCase(),
    license_number: String(body.licenseNumber).trim().toUpperCase(),
    bank_account_last4: body.bankAccountLast4 || null,
    bank_ifsc: body.bankIfsc || null,
    status: 'pending',
  });

  if (Array.isArray(body.documents) && body.documents.length > 0) {
    await shopRepo.upsertDocuments(
      supabaseAdmin,
      body.documents.map((doc) => ({
        documentable_id: partner.id,
        documentable_type: 'delivery_partner',
        document_type: doc.documentType,
        document_number: doc.documentNumber || null,
        file_name: doc.fileName,
        file_url: doc.fileUrl,
      }))
    );
  }

  return partner;
}

export async function getPartnerProfile(supabaseAdmin, userId) {
  return getPartnerOrThrow(supabaseAdmin, userId);
}

export async function updatePartnerProfile(supabaseAdmin, userId, body) {
  const partner = await getPartnerOrThrow(supabaseAdmin, userId);
  const updates = {};
  if (body.name !== undefined) updates.name = String(body.name).trim();
  if (body.city !== undefined) updates.city = String(body.city).trim();
  if (body.pincode !== undefined) updates.pincode = String(body.pincode).trim();
  if (body.availability !== undefined) updates.availability = body.availability;
  if (body.vehicleType !== undefined) updates.vehicle_type = body.vehicleType;
  if (body.vehicleNumber !== undefined) updates.vehicle_number = String(body.vehicleNumber).toUpperCase();
  if (body.licenseNumber !== undefined) updates.license_number = String(body.licenseNumber).trim().toUpperCase();
  if (body.phone !== undefined) updates.phone = String(body.phone).replace(/\D/g, '').slice(-10);
  if (body.bankAccountLast4 !== undefined) updates.bank_account_last4 = body.bankAccountLast4;
  if (body.bankIfsc !== undefined) updates.bank_ifsc = body.bankIfsc;
  return deliveryRepo.updateDeliveryPartnerById(supabaseAdmin, partner.id, updates);
}

export async function listAssignments(supabaseAdmin, userId, statusFilter = '') {
  const partner = await getPartnerOrThrow(supabaseAdmin, userId);
  const rows = await deliveryRepo.listAssignmentsForPartner(supabaseAdmin, partner.id);
  if (statusFilter === 'requests') {
    return rows.filter((a) => a.assignment_status === 'pending_acceptance');
  }
  if (statusFilter === 'active') {
    return rows.filter((a) => ['assigned', 'picked_up', 'out_for_delivery'].includes(a.assignment_status));
  }
  if (statusFilter === 'completed') {
    return rows.filter((a) => a.assignment_status === 'completed');
  }
  if (statusFilter === 'cancelled') {
    return rows.filter((a) => ['cancelled', 'rejected'].includes(a.assignment_status));
  }
  return rows;
}

const CLAIMED_ASSIGNMENT_STATUSES = new Set([
  'assigned',
  'picked_up',
  'out_for_delivery',
  'completed',
]);

export async function respondToRequest(supabaseAdmin, userId, assignmentId, action) {
  const partner = await getPartnerOrThrow(supabaseAdmin, userId);
  const assignment = await deliveryRepo.findAssignmentById(supabaseAdmin, assignmentId, partner.id);

  if (assignment.assignment_status !== 'pending_acceptance') {
    throw new AppError(
      'This delivery request is no longer pending acceptance.',
      409,
      'ASSIGNMENT_NOT_PENDING'
    );
  }

  if (action === 'accept') {
    const orderAssignments = await deliveryRepo.listAssignmentsForOrder(
      supabaseAdmin,
      assignment.order_id
    );
    const alreadyClaimed = (orderAssignments || []).some(
      (a) => a.id !== assignment.id && CLAIMED_ASSIGNMENT_STATUSES.has(a.assignment_status)
    );
    if (alreadyClaimed) {
      throw new AppError(
        'This order has already been accepted by another delivery partner.',
        409,
        'ORDER_ALREADY_CLAIMED'
      );
    }

    const claimed = await deliveryRepo.claimAssignment(supabaseAdmin, assignmentId, partner.id);
    if (!claimed) {
      throw new AppError(
        'This delivery request is no longer available.',
        409,
        'ASSIGNMENT_NOT_PENDING'
      );
    }

    await deliveryRepo.cancelOtherPendingAssignments(
      supabaseAdmin,
      assignment.order_id,
      assignmentId
    );
    return claimed;
  }

  return deliveryRepo.updateAssignmentById(supabaseAdmin, assignmentId, {
    assignment_status: 'rejected',
  });
}

export async function confirmPickup(supabaseAdmin, userId, assignmentId, pickupNotes = '') {
  const partner = await getPartnerOrThrow(supabaseAdmin, userId);
  const assignment = await deliveryRepo.findAssignmentById(supabaseAdmin, assignmentId, partner.id);
  const updated = await deliveryRepo.updateAssignmentById(supabaseAdmin, assignmentId, {
    assignment_status: 'out_for_delivery',
    pickup_verified: true,
    pickup_notes: String(pickupNotes).trim(),
    picked_up_at: new Date().toISOString(),
  });
  if (assignment.shop_order_id) {
    await orderRepo.releaseReservedStockOnPickup(
      supabaseAdmin,
      assignment.shop_order_id,
      'out_for_delivery'
    );
  } else {
    const shopOrders = await orderRepo.findShopOrdersByOrderId(supabaseAdmin, assignment.order_id);
    if (shopOrders.length > 0) {
      for (const so of shopOrders) {
        await orderRepo.releaseReservedStockOnPickup(supabaseAdmin, so.id, 'out_for_delivery');
      }
    } else {
      await orderRepo.updateOrderById(supabaseAdmin, assignment.order_id, {
        status: 'out_for_delivery',
      });
    }
  }
  return updated;
}

export async function confirmDelivery(supabaseAdmin, userId, assignmentId, body = {}) {
  const partner = await getPartnerOrThrow(supabaseAdmin, userId);
  const assignment = await deliveryRepo.findAssignmentById(supabaseAdmin, assignmentId, partner.id);
  const payment = (assignment.orders?.payments || [])[0];
  const isCod = payment?.payment_method === 'COD';

  if (isCod && !body.codCollected) {
    throw new AppError(
      `Confirm Cash on Delivery collection of ₹${assignment.orders?.total_amount || 0} before marking delivered.`,
      422,
      'COD_CONFIRMATION_REQUIRED'
    );
  }

  const updated = await deliveryRepo.updateAssignmentById(supabaseAdmin, assignmentId, {
    assignment_status: 'completed',
    cashondelivery_collected: isCod ? Number(assignment.orders?.total_amount || 0) : 0,
    delivery_proof_note: String(body.deliveryProofNote || '').trim(),
    delivered_at: new Date().toISOString(),
  });

  await orderRepo.updateOrderById(supabaseAdmin, assignment.order_id, { status: 'delivered' });
  if (assignment.shop_order_id) {
    await orderRepo.updateShopOrderById(supabaseAdmin, assignment.shop_order_id, {
      status: 'delivered',
    });
  } else {
    const shopOrders = await orderRepo.findShopOrdersByOrderId(supabaseAdmin, assignment.order_id);
    for (const so of shopOrders || []) {
      await orderRepo.updateShopOrderById(supabaseAdmin, so.id, { status: 'delivered' });
    }
  }

  if (isCod && payment?.id) {
    await supabaseAdmin
      .from('payments')
      .update({ payment_status: 'successful', paid_at: new Date().toISOString() })
      .eq('id', payment.id);
  }

  return updated;
}

export async function getEarningsReport(supabaseAdmin, userId, { from = '', to = '' } = {}) {
  const completed = await listAssignments(supabaseAdmin, userId, 'completed');
  const filtered = completed.filter((a) => {
    const day = (a.delivered_at || a.created_at).slice(0, 10);
    if (from && day < from) return false;
    if (to && day > to) return false;
    return true;
  });

  const totalEarnings = filtered.reduce((sum, a) => sum + Number(a.total_payout || 0), 0);
  const totalTips = filtered.reduce((sum, a) => sum + Number(a.tip_amount || 0), 0);

  return {
    completedCount: filtered.length,
    totalEarnings,
    totalTips,
    deliveries: filtered,
  };
}
