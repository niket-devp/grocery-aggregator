import { unwrapSupabase } from '../utils/dbHelper.js';

export async function fetchStorefrontProductsRpc(supabase, pincode) {
  return unwrapSupabase(
    await supabase.rpc('get_storefront_products_by_pincode', { p_pincode: pincode })
  );
}

export async function listCategories(supabase) {
  return unwrapSupabase(await supabase.from('categories').select('*').order('name'));
}

export async function listMasterProducts(supabase) {
  return unwrapSupabase(
    await supabase
      .from('master_products')
      .select('*, categories(category_id, name, type, slug), product_pincode_rules(*)')
      .order('created_at', { ascending: false })
  );
}

export async function findMasterProductByName(supabase, name) {
  const { data } = await supabase
    .from('master_products')
    .select('*')
    .ilike('name', String(name || '').trim())
    .maybeSingle();
  return data || null;
}

export async function insertMasterProduct(supabase, payload) {
  return unwrapSupabase(
    await supabase
      .from('master_products')
      .insert(payload)
      .select('*, categories(category_id, name, type, slug), product_pincode_rules(*)')
      .single()
  );
}

export async function incrementShopProductStock(supabase, shopProductId, delta) {
  const { data: current, error } = await supabase
    .from('shop_products')
    .select('shop_products_id, stock')
    .eq('shop_products_id', shopProductId)
    .single();
  if (error || !current) return null;

  const nextStock = Math.max(0, Number(current.stock || 0) + Number(delta || 0));
  return unwrapSupabase(
    await supabase
      .from('shop_products')
      .update({ stock: nextStock })
      .eq('shop_products_id', shopProductId)
      .select()
      .single()
  );
}

export async function updateMasterProduct(supabase, productId, updates) {
  return unwrapSupabase(
    await supabase
      .from('master_products')
      .update(updates)
      .eq('master_products_id', productId)
      .select('*, categories(category_id, name, type, slug), product_pincode_rules(*)')
      .single(),
    'Master product not found.'
  );
}

export async function deleteMasterProduct(supabase, productId) {
  unwrapSupabase(
    await supabase.from('master_products').delete().eq('master_products_id', productId)
  );
}

export async function upsertPincodeRule(supabase, payload) {
  return unwrapSupabase(
    await supabase
      .from('product_pincode_rules')
      .upsert(payload, { onConflict: 'master_products_id,pincode' })
      .select()
      .single()
  );
}

export async function deletePincodeRule(supabase, productId, pincode) {
  unwrapSupabase(
    await supabase
      .from('product_pincode_rules')
      .delete()
      .eq('master_products_id', productId)
      .eq('pincode', String(pincode).trim())
  );
}

export async function listPincodeNeighbors(supabase, sourcePincode = '') {
  let query = supabase.from('pincode_neighbors').select('*').order('priority_rank');
  if (sourcePincode) query = query.eq('source_pincode', sourcePincode);
  return unwrapSupabase(await query);
}

export async function upsertPincodeNeighbor(supabase, payload) {
  return unwrapSupabase(
    await supabase
      .from('pincode_neighbors')
      .upsert(payload, { onConflict: 'source_pincode,nearest_pincode' })
      .select()
      .single()
  );
}

export async function deletePincodeNeighbor(supabase, id) {
  unwrapSupabase(await supabase.from('pincode_neighbors').delete().eq('pincode_neighbors_id', id));
}

export async function listShopProducts(supabase, shopId = null) {
  let query = supabase
    .from('shop_products')
    .select('*, shops(shop_id, shop_name, pincode, address), master_products(name, unit, mrp, threshold, image_url, categories(category_id, name, type))');
  if (shopId) query = query.eq('shop_id', shopId);
  return unwrapSupabase(await query);
}

export async function findShopProductById(supabase, shopProductId) {
  return unwrapSupabase(
    await supabase
      .from('shop_products')
      .select('*, shops(shop_id, shop_name, pincode, address, phone, gst_number), master_products(master_products_id, name, description, mrp, image_url, category_id, categories(name, type))')
      .eq('shop_products_id', shopProductId)
      .single(),
    'Shop product not found.'
  );
}

export async function insertShopProduct(supabase, payload) {
  return unwrapSupabase(
    await supabase
      .from('shop_products')
      .insert(payload)
      .select('*, shops(shop_id, shop_name, pincode, address), master_products(name, unit, mrp, threshold, image_url, categories(category_id, name, type))')
      .single()
  );
}

export async function updateShopProduct(supabase, shopProductId, shopId, updates) {
  return unwrapSupabase(
    await supabase
      .from('shop_products')
      .update(updates)
      .eq('shop_products_id', shopProductId)
      .eq('shop_id', shopId)
      .select('*, shops(shop_id, shop_name, pincode, address), master_products(name, unit, mrp, threshold, image_url, categories(category_id, name, type))')
      .single(),
    'Shop product not found.'
  );
}

export async function deleteShopProduct(supabase, shopProductId, shopId) {
  unwrapSupabase(
    await supabase
      .from('shop_products')
      .delete()
      .eq('shop_products_id', shopProductId)
      .eq('shop_id', shopId)
  );
}

export async function upsertShopPermission(supabase, payload) {
  return unwrapSupabase(
    await supabase
      .from('shop_product_permissions')
      .upsert(payload, { onConflict: 'shop_id,master_product_id' })
      .select()
      .single()
  );
}

export async function listShopPermissions(supabase, shopId = null) {
  let query = supabase
    .from('shop_product_permissions')
    .select('*, shops(shop_name), master_products(name, mrp, unit)')
    .order('created_at', { ascending: false });
  if (shopId) query = query.eq('shop_id', shopId);
  return unwrapSupabase(await query);
}

export async function updateShopPermission(supabase, id, updates) {
  return unwrapSupabase(
    await supabase.from('shop_product_permissions').update(updates).eq('id', id).select().single(),
    'Permission request not found.'
  );
}

export async function insertProductRequest(supabase, payload) {
  return unwrapSupabase(
    await supabase
      .from('product_requests')
      .insert(payload)
      .select('*, shops(shop_name), categories(name)')
      .single()
  );
}

export async function listProductRequests(supabase, shopId = null) {
  let query = supabase
    .from('product_requests')
    .select('*, shops(shop_name), categories(name)')
    .order('created_at', { ascending: false });
  if (shopId) query = query.eq('shop_id', shopId);
  return unwrapSupabase(await query);
}

export async function updateProductRequest(supabase, id, updates) {
  return unwrapSupabase(
    await supabase.from('product_requests').update(updates).eq('id', id).select().single(),
    'Product request not found.'
  );
}
