import { getSupabaseAdmin, isSupabaseConfigured } from '../config/supabase.js';
import { sendSuccess } from '../utils/apiResponse.js';

export async function getHealth(_req, res) {
  const configured = isSupabaseConfigured();
  if (!configured) {
    return sendSuccess(res, {
      message: 'Express API is running. Configure backend/.env to connect Supabase.',
      data: {
        service: 'freshcart-api',
        supabaseConfigured: false,
        databaseConnected: false,
      },
    });
  }

  try {
    const supabase = getSupabaseAdmin();
    const { error } = await supabase.from('categories').select('category_id').limit(1);
    return sendSuccess(res, {
      data: {
        service: 'freshcart-api',
        supabaseConfigured: true,
        databaseConnected: !error,
        ...(error ? { databaseError: error.message } : {}),
      },
    });
  } catch (err) {
    return sendSuccess(res, {
      statusCode: 500,
      data: {
        service: 'freshcart-api',
        supabaseConfigured: true,
        databaseConnected: false,
        error: err.message,
      },
    });
  }
}
