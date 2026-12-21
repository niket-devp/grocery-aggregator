import { unwrapSupabase } from '../utils/dbHelper.js';

export async function listDeliveryPartners(supabase, statusFilter = '') {
  let query = supabase
    .from('delivery_partners')
    .select('*, users!delivery_partners_user_id_fkey(fullname, email, phone, address)')
    .order('created_at', { ascending: false });
  if (statusFilter) query = query.eq('status', statusFilter);
  return unwrapSupabase(await query);
}

export async function findPartnerByUserId(supabase, userId) {
  const { data } = await supabase
    .from('delivery_partners')
    .select('*, users!delivery_partners_user_id_fkey(fullname, username, email, phone, address, photo, notification_status)')
    .eq('user_id', userId)
    .maybeSingle();
  return data || null;
}

export async function findAvailablePartnerInZone(supabase, pincode) {
  const { data } = await supabase
    .from('delivery_partners')
    .select('*')
    .eq('pincode', pincode)
    .eq('status', 'active')
    .eq('availability', 'available')
    .order('rating', { ascending: false })
    .limit(1)
    .maybeSingle();
  return data || null;
}

export async function listActiveDeliveryPartners(supabase) {
  return unwrapSupabase(
    await supabase
      .from('delivery_partners')
      .select('id, user_id, name, phone, city, pincode, status, availability')
      .eq('status', 'active')
      .order('rating', { ascending: false })
  );
}

export async function insertDeliveryPartner(supabase, payload) {
  return unwrapSupabase(
    await supabase
      .from('delivery_partners')
      .insert(payload)
      .select('*, users!delivery_partners_user_id_fkey(fullname, email, phone, address)')
      .single()
  );
}

export async function updateDeliveryPartnerById(supabase, partnerId, updates) {
  return unwrapSupabase(
    await supabase
      .from('delivery_partners')
      .update(updates)
      .eq('id', partnerId)
      .select('*, users!delivery_partners_user_id_fkey(fullname, email, phone, address)')
      .single(),
    'Delivery partner not found.'
  );
}

export async function deleteDeliveryPartnerById(supabase, partnerId) {
  unwrapSupabase(await supabase.from('delivery_partners').delete().eq('id', partnerId));
}

export async function insertDeliveryAssignment(supabase, payload) {
  return unwrapSupabase(
    await supabase.from('delivery_assignments').insert(payload).select().single()
  );
}

export async function insertDeliveryAssignments(supabase, payloads) {
  if (!Array.isArray(payloads) || payloads.length === 0) return [];
  return unwrapSupabase(
    await supabase
      .from('delivery_assignments')
      .upsert(payloads, { onConflict: 'order_id,delivery_partner_id', ignoreDuplicates: true })
      .select()
  );
}

export async function listAssignmentsForOrder(supabase, orderId) {
  return unwrapSupabase(
    await supabase
      .from('delivery_assignments')
      .select('*')
      .eq('order_id', orderId)
  );
}

export async function claimAssignment(supabase, assignmentId, partnerId) {
  const { data, error } = await supabase
    .from('delivery_assignments')
    .update({ assignment_status: 'assigned' })
    .eq('id', assignmentId)
    .eq('delivery_partner_id', partnerId)
    .eq('assignment_status', 'pending_acceptance')
    .select()
    .maybeSingle();

  if (error) {
    unwrapSupabase({ data, error });
  }
  return data || null;
}

export async function cancelOtherPendingAssignments(supabase, orderId, acceptedAssignmentId) {
  return unwrapSupabase(
    await supabase
      .from('delivery_assignments')
      .update({ assignment_status: 'cancelled' })
      .eq('order_id', orderId)
      .neq('id', acceptedAssignmentId)
      .eq('assignment_status', 'pending_acceptance')
      .select('id')
  );
}

export async function listAssignmentsForPartner(supabase, partnerId) {
  return unwrapSupabase(
    await supabase
      .from('delivery_assignments')
      .select('*, orders(id, order_code, address_snapshot, delivery_instructions, total_amount, status, users!orders_customer_id_fkey(fullname, phone), shops(shop_name, address, phone, pincode), payments(payment_method, payment_status), order_items(id, product_name_snapshot, unit_snapshot, quantity))')
      .eq('delivery_partner_id', partnerId)
      .order('created_at', { ascending: false })
  );
}

export async function findAssignmentById(supabase, assignmentId, partnerId = null) {
  let query = supabase
    .from('delivery_assignments')
    .select('*, orders(id, order_code, shop_id, total_amount, payments(id, payment_method))')
    .eq('id', assignmentId);
  if (partnerId) query = query.eq('delivery_partner_id', partnerId);
  return unwrapSupabase(await query.single(), 'Delivery assignment not found.');
}

export async function updateAssignmentById(supabase, assignmentId, updates) {
  return unwrapSupabase(
    await supabase
      .from('delivery_assignments')
      .update(updates)
      .eq('id', assignmentId)
      .select()
      .single(),
    'Delivery assignment not found.'
  );
}
