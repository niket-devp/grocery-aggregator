import { Router } from 'express';
import { requireAuth, requireRole } from '../middleware/auth.js';

const router = Router();

/**
 * Allows any authenticated user to submit a shop registration request.
 */
router.post('/register', requireAuth, async (req, res, next) => {
  try {
    const {
      shopName,
      ownerName = req.user.fullname,
      phone = req.user.phone,
      email = req.user.email,
      gstNumber,
      fssaiLicence = '',
      address,
      city,
      pincode,
    } = req.body || {};

    if (!shopName || !address || !city || !/^\d{6}$/.test(String(pincode || ''))) {
      return res.status(400).json({ error: 'shopName, address, city, and valid 6-digit pincode are required.' });
    }

    const { data, error } = await req.supabaseAdmin
      .from('shops')
      .insert({
        user_id: req.user.user_id,
        shop_name: String(shopName).trim(),
        owner_name: String(ownerName).trim(),
        email,
        phone,
        gst_number: gstNumber ? String(gstNumber).trim().toUpperCase() : null,
        fssai_licence: fssaiLicence,
        address,
        city,
        pincode,
        status: 'pending',
      })
      .select()
      .single();

    if (error) return next(error);
    return res.status(201).json({ shop: data });
  } catch (err) {
    return next(err);
  }
});

router.use(requireAuth, requireRole('shopkeeper', 'admin'));

router.get('/products', async (req, res, next) => {
  try {
    const { data: shop } = await req.supabaseAdmin
      .from('shops')
      .select('shop_id')
      .eq('user_id', req.user.user_id)
      .maybeSingle();

    if (!shop) return res.status(404).json({ error: 'Shop profile not found.' });

    const { data, error } = await req.supabaseAdmin
      .from('shop_products')
      .select('*, master_products(name, unit, mrp, categories(name))')
      .eq('shop_id', shop.shop_id);

    if (error) return next(error);
    return res.json({ products: data || [] });
  } catch (err) {
    return next(err);
  }
});

router.post('/orders/:shopOrderId/accept', async (req, res, next) => {
  try {
    const { data, error } = await req.supabaseAdmin.rpc('accept_shop_order', {
      p_shop_order_id: req.params.shopOrderId,
    });
    if (error) return next(error);
    return res.json({ shopOrder: data });
  } catch (err) {
    return next(err);
  }
});

export default router;
