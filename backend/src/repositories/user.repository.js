import { unwrapSupabase } from '../utils/dbHelper.js';

export async function findUserById(supabase, userId) {
  return unwrapSupabase(
    await supabase.from('users').select('*').eq('user_id', userId).single(),
    'User not found.'
  );
}

export async function findUserByIdentifier(supabase, identifier) {
  const clean = String(identifier || '').trim().toLowerCase();
  const { data } = await supabase
    .from('users')
    .select('user_id, email, username, role, is_active')
    .or(`email.eq.${clean},username.eq.${clean}`)
    .maybeSingle();
  return data || null;
}

export async function findUserByUsername(supabase, username) {
  const clean = String(username || '').trim().toLowerCase();
  if (!clean) return null;
  const { data } = await supabase
    .from('users')
    .select('user_id, email, username, role, is_active')
    .eq('username', clean)
    .maybeSingle();
  return data || null;
}

export async function updateUserById(supabase, userId, updates) {
  return unwrapSupabase(
    await supabase.from('users').update(updates).eq('user_id', userId).select().single(),
    'User not found.'
  );
}

export async function listCustomersWithStats(supabase) {
  return unwrapSupabase(
    await supabase
      .from('users')
      .select('user_id, username, fullname, email, phone, address, pincode, is_active, created_at')
      .eq('role', 'customer')
      .order('created_at', { ascending: false })
  );
}

export async function listAddressesByUser(supabase, userId) {
  return unwrapSupabase(
    await supabase
      .from('customer_addresses')
      .select('*')
      .eq('user_id', userId)
      .order('is_default', { ascending: false })
      .order('created_at', { ascending: false })
  );
}

export async function findAddressById(supabase, userId, addressId) {
  return unwrapSupabase(
    await supabase
      .from('customer_addresses')
      .select('*')
      .eq('customer_addresses_id', addressId)
      .eq('user_id', userId)
      .single(),
    'Address not found.'
  );
}

export async function clearDefaultAddress(supabase, userId) {
  unwrapSupabase(
    await supabase
      .from('customer_addresses')
      .update({ is_default: false })
      .eq('user_id', userId)
  );
}

export async function insertAddress(supabase, payload) {
  return unwrapSupabase(
    await supabase.from('customer_addresses').insert(payload).select().single()
  );
}

export async function updateAddressById(supabase, userId, addressId, updates) {
  return unwrapSupabase(
    await supabase
      .from('customer_addresses')
      .update(updates)
      .eq('customer_addresses_id', addressId)
      .eq('user_id', userId)
      .select()
      .single(),
    'Address not found.'
  );
}

export async function deleteAddressById(supabase, userId, addressId) {
  unwrapSupabase(
    await supabase
      .from('customer_addresses')
      .delete()
      .eq('customer_addresses_id', addressId)
      .eq('user_id', userId)
  );
}
