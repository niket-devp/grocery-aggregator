import { unwrapSupabase } from '../utils/dbHelper.js';// return data or throw error if any

export async function listAllShops(supabase, statusFilter = '') {
  let query = supabase
    .from('shops')
    .select('*, users!shops_user_id_fkey(user_id, username, fullname, email, phone, is_active)')
    .order('created_at', { ascending: false });
  if (statusFilter) query = query.eq('status', statusFilter);
  return unwrapSupabase(await query);
}

export async function findShopByUserId(supabase, userId) {
  const { data } = await supabase.from('shops').select('*').eq('user_id', userId).maybeSingle();
  return data || null;
}

export async function findShopById(supabase, shopId) {
  return unwrapSupabase(
    await supabase
      .from('shops')
      .select('*, users!shops_user_id_fkey(user_id, username, fullname, email, phone, is_active)')
      .eq('shop_id', shopId)
      .single(),
    'Shop not found.'
  );
}

export async function insertShop(supabase, payload) {
  return unwrapSupabase(
    await supabase
      .from('shops')
      .insert(payload)
      .select('*, users!shops_user_id_fkey(user_id, username, fullname, email, phone, is_active)')
      .single()
  );
}

export async function updateShopById(supabase, shopId, updates) {
  return unwrapSupabase(
    await supabase
      .from('shops')
      .update(updates)
      .eq('shop_id', shopId)
      .select('*, users!shops_user_id_fkey(user_id, username, fullname, email, phone, is_active)')
      .single(),
    'Shop not found.'
  );
}

export async function deleteShopById(supabase, shopId) {
  unwrapSupabase(await supabase.from('shops').delete().eq('shop_id', shopId));
}

export async function upsertDocuments(supabase, docs) {
  if (!docs || docs.length === 0) return [];
  return unwrapSupabase(
    await supabase
      .from('documents')
      .upsert(docs, { onConflict: 'documentable_id,documentable_type,document_type' })
      .select()
  );
}

export async function listDocuments(supabase, { type = '', status = '', ownerIds = [] } = {}) {
  let query = supabase.from('documents').select('*').order('uploaded_at', { ascending: false });
  if (type) query = query.eq('documentable_type', type);
  if (status) query = query.eq('verification_status', status);
  if (Array.isArray(ownerIds) && ownerIds.length > 0) {
    query = query.in('documentable_id', ownerIds);
  }
  return unwrapSupabase(await query);
}

export async function updateDocumentVerification(supabase, docId, updates) {
  return unwrapSupabase(
    await supabase.from('documents').update(updates).eq('id', docId).select().single(),
    'Document not found.'
  );
}
