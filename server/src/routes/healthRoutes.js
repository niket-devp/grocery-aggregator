import { Router } from 'express';
import { getSupabaseAdmin, isSupabaseConfigured } from '../config/supabase.js';

const router = Router();

router.get('/', async (_req, res) => {
  const configured = isSupabaseConfigured();
  if (!configured) {
    return res.json({
      ok: true,
      service: 'freshcart-api',
      supabaseConfigured: false,
      databaseConnected: false,
      message: 'Express server is running. Configure server/.env to connect Supabase.',
    });
  }

  try {
    const supabase = getSupabaseAdmin();
    const { error } = await supabase.from('categories').select('category_id').limit(1);
    return res.json({
      ok: true,
      service: 'freshcart-api',
      supabaseConfigured: true,
      databaseConnected: !error,
      ...(error ? { databaseError: error.message } : {}),
    });
  } catch (err) {
    return res.status(500).json({
      ok: false,
      service: 'freshcart-api',
      supabaseConfigured: true,
      databaseConnected: false,
      error: err.message,
    });
  }
});

export default router;
