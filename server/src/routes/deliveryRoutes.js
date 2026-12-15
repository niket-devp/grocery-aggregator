import { Router } from 'express';
import { requireAuth, requireRole } from '../middleware/auth.js';

const router = Router();

/**
 * Allows an authenticated user to apply as a delivery partner.
 */
router.post('/register', requireAuth, async (req, res, next) => {
  try {
    const {
      name = req.user.fullname,
      phone = req.user.phone,
      city,
      pincode,
      vehicleType,
      vehicleNumber,
      licenseNumber,
    } = req.body || {};

    if (!city || !/^\d{6}$/.test(String(pincode || '')) || !vehicleType || !vehicleNumber || !licenseNumber) {
      return res.status(400).json({ error: 'city, 6-digit pincode, vehicleType, vehicleNumber, and licenseNumber are required.' });
    }

    const { data, error } = await req.supabaseAdmin
      .from('delivery_partners')
      .insert({
        user_id: req.user.user_id,
        name,
        phone,
        city,
        pincode,
        vehicle_type: vehicleType,
        vehicle_number: String(vehicleNumber).trim().toUpperCase(),
        license_number: String(licenseNumber).trim().toUpperCase(),
        status: 'pending',
      })
      .select()
      .single();

    if (error) return next(error);
    return res.status(201).json({ deliveryPartner: data });
  } catch (err) {
    return next(err);
  }
});

router.use(requireAuth, requireRole('delivery_partner', 'admin'));

router.get('/assignments', async (req, res, next) => {
  try {
    const { data: partner } = await req.supabaseAdmin
      .from('delivery_partners')
      .select('id')
      .eq('user_id', req.user.user_id)
      .maybeSingle();

    if (!partner) return res.status(404).json({ error: 'Delivery partner profile not found.' });

    const { data, error } = await req.supabaseAdmin
      .from('delivery_assignments')
      .select('*, orders(order_code, address_snapshot, total_amount, shops(shop_name, address, phone))')
      .eq('delivery_partner_id', partner.id)
      .order('created_at', { ascending: false });

    if (error) return next(error);
    return res.json({ assignments: data || [] });
  } catch (err) {
    return next(err);
  }
});

router.patch('/assignments/:assignmentId/pickup', async (req, res, next) => {
  try {
    const { pickupNotes = '' } = req.body || {};
    const { data, error } = await req.supabaseAdmin
      .from('delivery_assignments')
      .update({
        assignment_status: 'picked_up',
        pickup_verified: true,
        pickup_notes: pickupNotes,
        picked_up_at: new Date().toISOString(),
      })
      .eq('id', req.params.assignmentId)
      .select()
      .single();

    if (error) return next(error);
    return res.json({ assignment: data });
  } catch (err) {
    return next(err);
  }
});

router.patch('/assignments/:assignmentId/deliver', async (req, res, next) => {
  try {
    const { deliveryProofNote = '', codCollected = 0 } = req.body || {};
    const { data, error } = await req.supabaseAdmin
      .from('delivery_assignments')
      .update({
        assignment_status: 'completed',
        delivery_proof_note: deliveryProofNote,
        cashondelivery_collected: Number(codCollected) || 0,
        delivered_at: new Date().toISOString(),
      })
      .eq('id', req.params.assignmentId)
      .select()
      .single();

    if (error) return next(error);
    return res.json({ assignment: data });
  } catch (err) {
    return next(err);
  }
});

export default router;
