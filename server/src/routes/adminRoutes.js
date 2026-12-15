import { Router } from 'express';
import { requireAuth, requireRole } from '../middleware/auth.js';

const router = Router();
router.use(requireAuth, requireRole('admin'));

router.get('/shopkeepers', async (req, res, next) => {
  try {
    const { data, error } = await req.supabaseAdmin
      .from('shops')
      .select('*')
      .order('created_at', { ascending: false });
    if (error) return next(error);
    return res.json({ shopkeepers: data || [] });
  } catch (err) {
    return next(err);
  }
});

router.patch('/shopkeepers/:shopId/status', async (req, res, next) => {
  try {
    const { status } = req.body || {};
    if (!['pending', 'active', 'inactive'].includes(status)) {
      return res.status(400).json({ error: 'Status must be pending, active, or inactive.' });
    }

    const { data, error } = await req.supabaseAdmin
      .from('shops')
      .update({
        status,
        approved_by: status === 'active' ? req.user.user_id : null,
        approved_at: status === 'active' ? new Date().toISOString() : null,
      })
      .eq('shop_id', req.params.shopId)
      .select()
      .single();

    if (error) return next(error);

    if (status === 'active' && data?.user_id) {
      await req.supabaseAdmin.from('notifications').insert({
        recipient_user_id: data.user_id,
        type: 'shop_approval',
        title: `Shop Approved — ${data.shop_name}`,
        message: `Your shop (${data.shop_name}) has been approved by Admin and is now active.`,
        metadata: { shop_id: data.shop_id },
      });
    }

    return res.json({ shopkeeper: data });
  } catch (err) {
    return next(err);
  }
});

router.get('/delivery-partners', async (req, res, next) => {
  try {
    const { data, error } = await req.supabaseAdmin
      .from('delivery_partners')
      .select('*, users(fullname, email, phone)')
      .order('created_at', { ascending: false });
    if (error) return next(error);
    return res.json({ deliveryPartners: data || [] });
  } catch (err) {
    return next(err);
  }
});

router.patch('/delivery-partners/:partnerId/status', async (req, res, next) => {
  try {
    const { status } = req.body || {};
    if (!['pending', 'active', 'inactive'].includes(status)) {
      return res.status(400).json({ error: 'Status must be pending, active, or inactive.' });
    }

    const { data, error } = await req.supabaseAdmin
      .from('delivery_partners')
      .update({
        status,
        approved_by: status === 'active' ? req.user.user_id : null,
        approved_at: status === 'active' ? new Date().toISOString() : null,
      })
      .eq('id', req.params.partnerId)
      .select()
      .single();

    if (error) return next(error);
    return res.json({ deliveryPartner: data });
  } catch (err) {
    return next(err);
  }
});

router.get('/products', async (req, res, next) => {
  try {
    const { data, error } = await req.supabaseAdmin
      .from('master_products')
      .select('*, categories(name, type), product_pincode_rules(*)')
      .order('created_at', { ascending: false });
    if (error) return next(error);
    return res.json({ products: data || [] });
  } catch (err) {
    return next(err);
  }
});

router.post('/products', async (req, res, next) => {
  try {
    const { categoryId, name, unit = '1 kg', mrp, threshold = 5, description = '' } = req.body || {};
    if (!categoryId || !name || Number(mrp) <= 0) {
      return res.status(400).json({ error: 'categoryId, name, and positive mrp are required.' });
    }

    const { data, error } = await req.supabaseAdmin
      .from('master_products')
      .insert({
        category_id: categoryId,
        name: String(name).trim(),
        unit: String(unit).trim(),
        mrp: Number(mrp),
        threshold: Number(threshold),
        description,
      })
      .select()
      .single();

    if (error) return next(error);
    return res.status(201).json({ product: data });
  } catch (err) {
    return next(err);
  }
});

router.put('/products/:productId/pincode-rule', async (req, res, next) => {
  try {
    const { pincode, accessType } = req.body || {};
    if (!/^\d{6}$/.test(String(pincode || '')) || !['allowed', 'blocked'].includes(accessType)) {
      return res.status(400).json({ error: 'Valid 6-digit pincode and accessType (allowed or blocked) required.' });
    }

    const { data, error } = await req.supabaseAdmin
      .from('product_pincode_rules')
      .upsert(
        {
          master_products_id: req.params.productId,
          pincode,
          access_type: accessType,
        },
        { onConflict: 'master_products_id,pincode' }
      )
      .select()
      .single();

    if (error) return next(error);
    return res.json({ rule: data });
  } catch (err) {
    return next(err);
  }
});

router.get('/margins', async (req, res, next) => {
  try {
    const { data, error } = await req.supabaseAdmin
      .from('margin_configs')
      .select('*, categories(name)');
    if (error) return next(error);
    return res.json({ margins: data || [] });
  } catch (err) {
    return next(err);
  }
});

router.put('/margins', async (req, res, next) => {
  try {
    const { categoryId = null, platformPercent, shopkeeperPercent, deliveryPercent } = req.body || {};
    const sum = Number(platformPercent) + Number(shopkeeperPercent) + Number(deliveryPercent);
    if (sum !== 100) {
      return res.status(400).json({ error: 'Commission percentages must total 100%.' });
    }

    const { data, error } = await req.supabaseAdmin
      .from('margin_configs')
      .upsert(
        {
          category_id: categoryId,
          platform_percent: Number(platformPercent),
          shopkeeper_percent: Number(shopkeeperPercent),
          delivery_percent: Number(deliveryPercent),
        },
        { onConflict: 'category_id' }
      )
      .select()
      .single();

    if (error) return next(error);
    return res.json({ margin: data });
  } catch (err) {
    return next(err);
  }
});

router.get('/stock', async (req, res, next) => {
  try {
    const { data, error } = await req.supabaseAdmin
      .from('shop_products')
      .select('*, shops(shop_name, pincode), master_products(name, threshold)');
    if (error) return next(error);
    return res.json({ stock: data || [] });
  } catch (err) {
    return next(err);
  }
});

export default router;
