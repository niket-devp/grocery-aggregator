import { unwrapSupabase } from '../utils/dbHelper.js';

export async function getOrCreateCart(supabase, customerId) {
  const { data: existing } = await supabase
    .from('cart')
    .select('*')
    .eq('customer_id', customerId)
    .maybeSingle();

  if (existing) return existing;

  return unwrapSupabase(
    await supabase.from('cart').insert({ customer_id: customerId }).select().single()
  );
}

export async function listCartItems(supabase, customerId) {
  return unwrapSupabase(
    await supabase
      .from('cart_items')
      .select(
        '*, shop_products(shop_products_id, shop_id, master_products_id, quantity, mrp, discount, stock, is_active, shops(shop_id, shop_name, pincode, address), master_products(master_products_id, name, category_id, image_url))'
      )
      .eq('customer_id', customerId)
      .order('created_at', { ascending: true })
  );
}

export async function upsertCartItem(supabase, payload) {
  return unwrapSupabase(
    await supabase
      .from('cart_items')
      .upsert(payload, { onConflict: 'cart_id,shop_product_id' })
      .select()
      .single()
  );
}

export async function findCartItemById(supabase, cartItemId, customerId) {
  return unwrapSupabase(
    await supabase
      .from('cart_items')
      .select('*, shop_products(shop_products_id, stock, shop_id, shops(shop_name))')
      .eq('cart_items_id', cartItemId)
      .eq('customer_id', customerId)
      .single(),
    'Cart item not found.'
  );
}

export async function updateCartItemQty(supabase, cartItemId, customerId, quantity) {
  return unwrapSupabase(
    await supabase
      .from('cart_items')
      .update({ quantity })
      .eq('cart_items_id', cartItemId)
      .eq('customer_id', customerId)
      .select()
      .single(),
    'Cart item not found.'
  );
}

export async function deleteCartItem(supabase, cartItemId, customerId) {
  unwrapSupabase(
    await supabase
      .from('cart_items')
      .delete()
      .eq('cart_items_id', cartItemId)
      .eq('customer_id', customerId)
  );
}

export async function clearCart(supabase, customerId) {
  unwrapSupabase(await supabase.from('cart_items').delete().eq('customer_id', customerId));
}
