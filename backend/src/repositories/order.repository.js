import { unwrapSupabase } from '../utils/dbHelper.js';

export async function insertOrder(supabase, payload) {
  return unwrapSupabase(await supabase.from('orders').insert(payload).select().single());
}

export async function insertShopOrder(supabase, payload) {
  return unwrapSupabase(await supabase.from('shop_orders').insert(payload).select().single());
}

export async function insertOrderItems(supabase, items) {
  return unwrapSupabase(await supabase.from('order_items').insert(items).select());
}

export async function insertPayment(supabase, payload) {
  return unwrapSupabase(await supabase.from('payments').insert(payload).select().single());
}

export async function listOrdersForCustomer(supabase, customerId) {
  return unwrapSupabase(
    await supabase
      .from('orders')
      .select('*, shops(shop_name, gst_number, address, phone), shop_orders(*), order_items(*), payments(*), order_status_history(*), delivery_assignments(*, delivery_partners(name, phone, vehicle_type, vehicle_number))')
      .eq('customer_id', customerId)
      .order('created_at', { ascending: false })
  );
}

export async function findOrderById(supabase, orderId) {
  return unwrapSupabase(
    await supabase
      .from('orders')
      .select('*, shops(shop_id, shop_name, gst_number, address, phone, pincode), shop_orders(*), order_items(*), payments(*), order_status_history(*), delivery_assignments(*, delivery_partners(name, phone, vehicle_type, vehicle_number))')
      .eq('id', orderId)
      .single(),
    'Order not found.'
  );
}

export async function updateOrderById(supabase, orderId, updates) {
  return unwrapSupabase(
    await supabase.from('orders').update(updates).eq('id', orderId).select().single(),
    'Order not found.'
  );
}

export async function listAllOrdersAdmin(supabase, { status = '', shopId = '' } = {}) {
  let query = supabase
    .from('orders')
    .select('*, users!orders_customer_id_fkey(fullname, phone), shops(shop_name, pincode), shop_orders(*), order_items(*), payments(*), delivery_assignments(id, assignment_status, delivery_partners(id, name, phone))')
    .order('created_at', { ascending: false });
  if (status) query = query.eq('status', status);
  if (shopId) query = query.eq('shop_id', shopId);
  return unwrapSupabase(await query);
}

export async function listShopOrdersForShop(supabase, shopId) {
  return unwrapSupabase(
    await supabase
      .from('shop_orders')
      .select('*, orders(id, order_code, customer_id, address_snapshot, pincode, created_at, users!orders_customer_id_fkey(fullname, phone), payments(payment_method, payment_status)), order_items(*)')
      .eq('shop_id', shopId)
      .order('created_at', { ascending: false })
  );
}

export async function findShopOrderById(supabase, shopOrderId) {
  return unwrapSupabase(
    await supabase.from('shop_orders').select('*').eq('id', shopOrderId).single(),
    'Shop order not found.'
  );
}

export async function updateShopOrderById(supabase, shopOrderId, updates) {
  return unwrapSupabase(
    await supabase.from('shop_orders').update(updates).eq('id', shopOrderId).select().single(),
    'Shop order not found.'
  );
}

export async function acceptShopOrderRpc(supabase, shopOrderId) {
  return unwrapSupabase(
    await supabase.rpc('accept_shop_order', { p_shop_order_id: shopOrderId })
  );
}

export async function insertReturnReplacement(supabase, payload) {
  return unwrapSupabase(
    await supabase.from('returns_replacements').insert(payload).select().single()
  );
}

export async function listReturnsForShop(supabase, shopId) {
  return unwrapSupabase(
    await supabase
      .from('returns_replacements')
      .select('*, orders!inner(id, order_code, shop_id, customer_id, users!orders_customer_id_fkey(fullname, phone)), order_items(*)')
      .eq('orders.shop_id', shopId)
      .order('requested_at', { ascending: false })
  );
}

export async function findReturnById(supabase, id) {
  return unwrapSupabase(
    await supabase
      .from('returns_replacements')
      .select('*, orders(id, shop_id, order_items(id, shop_product_id, quantity))')
      .eq('id', id)
      .single(),
    'Return request not found.'
  );
}

export async function updateReturnReplacement(supabase, id, updates) {
  return unwrapSupabase(
    await supabase.from('returns_replacements').update(updates).eq('id', id).select().single(),
    'Return request not found.'
  );
}
