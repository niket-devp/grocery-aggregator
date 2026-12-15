import { Router } from 'express';
import { requireAuth, requireSupabase } from '../middleware/auth.js';

const router = Router();
const PAGE_SIZE = 12;

/**
 * GET /api/customer/products
 * Queries active products in the given 6-digit pincode (or 1-level neighbor fallback)
 * sorted by lowest selling price.
 */
router.get('/products', requireSupabase, async (req, res, next) => {
  try {
    const pincode = String(req.query.pincode || '').trim();
    if (!/^\d{6}$/.test(pincode)) {
      return res.status(400).json({ error: 'A valid 6-digit pincode query parameter is required.' });
    }

    const q = String(req.query.q || '').trim().toLowerCase();
    const category = String(req.query.category || '').trim().toLowerCase();
    const unit = String(req.query.unit || '').trim().toLowerCase();
    const sort = String(req.query.sort || 'lowest_price');
    const page = Math.max(1, Number.parseInt(req.query.page, 10) || 1);

    const { data, error } = await req.supabaseAdmin.rpc('get_storefront_products_by_pincode', {
      p_pincode: pincode,
    });

    if (error) {
      return next(error);
    }

    const normalized = (data || []).map((row) => {
      const mrp = Number(row.mrp) || 0;
      const price = Number(row.selling_price) || 0;
      const discountPercent = mrp > 0 ? Math.round(((mrp - price) / mrp) * 100) : 0;
      return {
        id: row.shop_products_id,
        masterProductId: row.master_products_id,
        name: row.name,
        category: row.category_slug || row.category_name,
        categoryName: row.category_name,
        categoryType: row.category_type,
        unit: row.unit,
        price,
        mrp,
        discountPercent: Math.max(0, discountPercent),
        rating: 4.5,
        stock: Number(row.stock) || 0,
        shopId: row.shop_id,
        shopName: row.shop_name,
        shopPincode: row.shop_pincode,
        isNearestFallback: Boolean(row.is_nearest_fallback),
        distanceKm: Number(row.distance_km) || 0,
        imageUrl: row.image_url || '',
      };
    });

    const filtered = normalized.filter((item) => {
      const matchesQ =
        !q ||
        item.name.toLowerCase().includes(q) ||
        item.shopName.toLowerCase().includes(q);
      const matchesCategory =
        !category ||
        String(item.category).toLowerCase() === category ||
        String(item.categoryName).toLowerCase() === category;
      const matchesUnit = !unit || item.unit.toLowerCase().includes(unit);
      return matchesQ && matchesCategory && matchesUnit;
    });

    const sorted =
      sort === 'lowest_price'
        ? [...filtered].sort((a, b) => a.price - b.price)
        : filtered;

    const totalItems = sorted.length;
    const totalPages = Math.max(1, Math.ceil(totalItems / PAGE_SIZE));
    const offset = (page - 1) * PAGE_SIZE;

    return res.json({
      pincode,
      products: sorted.slice(offset, offset + PAGE_SIZE),
      totalPages,
      totalItems,
    });
  } catch (err) {
    return next(err);
  }
});

router.get('/addresses', requireAuth, async (req, res, next) => {
  try {
    const { data, error } = await req.supabaseAdmin
      .from('customer_addresses')
      .select('*')
      .eq('user_id', req.user.user_id)
      .order('is_default', { ascending: false })
      .order('created_at', { ascending: false });

    if (error) return next(error);
    return res.json({ addresses: data || [] });
  } catch (err) {
    return next(err);
  }
});

router.post('/addresses', requireAuth, async (req, res, next) => {
  try {
    const { label, fullName, phone, street, landmark = '', city, state, pincode, isDefault = false } = req.body || {};
    if (!label || !fullName || !/^\d{10}$/.test(String(phone || '')) || !street || !city || !state || !/^\d{6}$/.test(String(pincode || ''))) {
      return res.status(400).json({ error: 'All required address fields, 10-digit phone, and 6-digit pincode must be valid.' });
    }

    if (isDefault) {
      await req.supabaseAdmin
        .from('customer_addresses')
        .update({ is_default: false })
        .eq('user_id', req.user.user_id);
    }

    const { data, error } = await req.supabaseAdmin
      .from('customer_addresses')
      .insert({
        user_id: req.user.user_id,
        label,
        full_name: fullName,
        phone,
        street,
        landmark,
        city,
        state,
        pincode,
        is_default: Boolean(isDefault),
      })
      .select()
      .single();

    if (error) return next(error);
    return res.status(201).json({ address: data });
  } catch (err) {
    return next(err);
  }
});

router.delete('/addresses/:addressId', requireAuth, async (req, res, next) => {
  try {
    const { error } = await req.supabaseAdmin
      .from('customer_addresses')
      .delete()
      .eq('customer_addresses_id', req.params.addressId)
      .eq('user_id', req.user.user_id);

    if (error) return next(error);
    return res.json({ ok: true });
  } catch (err) {
    return next(err);
  }
});

router.get('/cart', requireAuth, async (req, res, next) => {
  try {
    const { data, error } = await req.supabaseAdmin
      .from('cart_items')
      .select('*, shop_products(*, shops(shop_name, pincode), master_products(name, image_url))')
      .eq('customer_id', req.user.user_id);

    if (error) return next(error);
    return res.json({ items: data || [] });
  } catch (err) {
    return next(err);
  }
});

router.post('/cart/items', requireAuth, async (req, res, next) => {
  try {
    const { shopProductId, quantity = 1 } = req.body || {};
    if (!shopProductId || Number(quantity) <= 0) {
      return res.status(400).json({ error: 'shopProductId and positive quantity are required.' });
    }

    let { data: cartRow } = await req.supabaseAdmin
      .from('cart')
      .select('cart_id')
      .eq('customer_id', req.user.user_id)
      .maybeSingle();

    if (!cartRow) {
      const created = await req.supabaseAdmin
        .from('cart')
        .insert({ customer_id: req.user.user_id })
        .select('cart_id')
        .single();
      if (created.error) return next(created.error);
      cartRow = created.data;
    }

    const { data, error } = await req.supabaseAdmin
      .from('cart_items')
      .upsert(
        {
          cart_id: cartRow.cart_id,
          customer_id: req.user.user_id,
          shop_product_id: shopProductId,
          quantity: Number(quantity),
        },
        { onConflict: 'cart_id,shop_product_id' }
      )
      .select()
      .single();

    if (error) return next(error);
    return res.status(201).json({ item: data });
  } catch (err) {
    return next(err);
  }
});

router.get('/orders', requireAuth, async (req, res, next) => {
  try {
    const { data, error } = await req.supabaseAdmin
      .from('orders')
      .select('*, shops(shop_name), order_items(*), payments(*), order_status_history(*)')
      .eq('customer_id', req.user.user_id)
      .order('created_at', { ascending: false });

    if (error) return next(error);
    return res.json({ orders: data || [] });
  } catch (err) {
    return next(err);
  }
});

router.post('/ratings', requireAuth, async (req, res, next) => {
  try {
    const { orderId, masterProductId, rating, comment = '' } = req.body || {};
    if (!orderId || !masterProductId || Number(rating) < 1 || Number(rating) > 5) {
      return res.status(400).json({ error: 'orderId, masterProductId, and rating (1-5) are required.' });
    }

    const { data, error } = await req.supabaseAdmin
      .from('product_ratings')
      .upsert(
        {
          customer_id: req.user.user_id,
          order_id: orderId,
          master_product_id: masterProductId,
          rating: Number(rating),
          comment: String(comment).trim(),
        },
        { onConflict: 'customer_id,master_product_id' }
      )
      .select()
      .single();

    if (error) return next(error);
    return res.status(201).json({ rating: data });
  } catch (err) {
    return next(err);
  }
});

export default router;
