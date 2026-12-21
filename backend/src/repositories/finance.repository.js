import { unwrapSupabase } from '../utils/dbHelper.js';

export async function listMargins(supabase) {
  return unwrapSupabase(
    await supabase.from('margin_configs').select('*, categories(category_id, name)')
  );
}

export async function findMarginForCategory(supabase, categoryId = null) {
  if (categoryId) {
    const { data } = await supabase
      .from('margin_configs')
      .select('*')
      .eq('category_id', categoryId)
      .maybeSingle();
    if (data) return data;
  }
  const { data: globalRow } = await supabase
    .from('margin_configs')
    .select('*')
    .is('category_id', null)
    .maybeSingle();

  return (
    globalRow || {
      platform_percent: 10,
      shopkeeper_percent: 80,
      delivery_percent: 10,
    }
  );
}

export async function upsertMargin(supabase, payload) {
  if (payload.category_id === null) {
    const { data: existing } = await supabase
      .from('margin_configs')
      .select('id')
      .is('category_id', null)
      .maybeSingle();

    if (existing) {
      return unwrapSupabase(
        await supabase
          .from('margin_configs')
          .update(payload)
          .eq('id', existing.id)
          .select()
          .single()
      );
    }
    return unwrapSupabase(await supabase.from('margin_configs').insert(payload).select().single());
  }

  return unwrapSupabase(
    await supabase
      .from('margin_configs')
      .upsert(payload, { onConflict: 'category_id' })
      .select()
      .single()
  );
}

export async function upsertProductRating(supabase, payload) {
  return unwrapSupabase(
    await supabase
      .from('product_ratings')
      .upsert(payload, { onConflict: 'customer_id,master_product_id' })
      .select()
      .single()
  );
}

export async function listRatingsByProduct(supabase, masterProductId) {
  return unwrapSupabase(
    await supabase
      .from('product_ratings')
      .select('*, users!product_ratings_customer_id_fkey(fullname)')
      .eq('master_product_id', masterProductId)
      .order('created_at', { ascending: false })
  );
}

export async function insertNotification(supabase, payload) {
  return unwrapSupabase(await supabase.from('notifications').insert(payload).select().single());
}

export async function insertNotifications(supabase, payloads) {
  if (!Array.isArray(payloads) || payloads.length === 0) return [];
  return unwrapSupabase(await supabase.from('notifications').insert(payloads).select());
}

export async function listNotificationsForUser(supabase, userId, unreadOnly = false) {
  let query = supabase
    .from('notifications')
    .select('*')
    .eq('recipient_user_id', userId)
    .order('created_at', { ascending: false });
  if (unreadOnly) query = query.eq('is_read', false);
  return unwrapSupabase(await query);
}

export async function markNotificationRead(supabase, id, userId) {
  return unwrapSupabase(
    await supabase
      .from('notifications')
      .update({ is_read: true })
      .eq('id', id)
      .eq('recipient_user_id', userId)
      .select()
      .single(),
    'Notification not found.'
  );
}

export async function deleteNotification(supabase, id, userId) {
  return unwrapSupabase(
    await supabase
      .from('notifications')
      .delete()
      .eq('id', id)
      .eq('recipient_user_id', userId)
      .select('id')
      .single(),
    'Notification not found.'
  );
}

export async function upsertStockNotifyRequest(supabase, payload) {
  return unwrapSupabase(
    await supabase
      .from('stock_notify_requests')
      .upsert(payload, { onConflict: 'customer_id,shop_product_id' })
      .select()
      .single()
  );
}

export async function findActiveOfferByCode(supabase, code) {
  const now = new Date().toISOString();
  const { data } = await supabase
    .from('offers_discounts')
    .select('*')
    .eq('code', String(code || '').trim().toUpperCase())
    .eq('is_active', true)
    .lte('starts_at', now)
    .gte('ends_at', now)
    .maybeSingle();
  return data || null;
}
