import { getSupabaseAdmin, isSupabaseConfigured } from '../config/supabase.js';
import AppError from '../utils/AppError.js';

export function requireSupabase(req, _res, next) {
  const supabase = getSupabaseAdmin();
  if (!isSupabaseConfigured() || !supabase) {
    return next(
      new AppError(
        'Supabase is not configured yet. Add SUPABASE_URL, SUPABASE_ANON_KEY, and SUPABASE_SERVICE_ROLE_KEY in backend/.env.',
        503,
        'SUPABASE_NOT_CONFIGURED'
      )
    );
  }
  req.supabaseAdmin = supabase;
  return next();
}

export async function requireAuth(req, _res, next) {
  const authHeader = req.headers.authorization || '';
  const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';

  if (!token) {
    return next(new AppError('Missing Authorization Bearer token.', 401, 'UNAUTHORIZED'));
  }

  const supabase = getSupabaseAdmin();
  if (!isSupabaseConfigured() || !supabase) {
    return next(new AppError('Supabase is not configured yet.', 503, 'SUPABASE_NOT_CONFIGURED'));
  }

  try {
    const { data: authData, error: authError } = await supabase.auth.getUser(token);
    if (authError || !authData?.user) {
      return next(new AppError('Invalid or expired authentication token.', 401, 'INVALID_TOKEN'));
    }

    const { data: profile, error: profileError } = await supabase
      .from('users')
      .select('user_id, username, fullname, email, phone, address, photo, notification_status, role, pincode, is_active, created_at')
      .eq('user_id', authData.user.id)
      .single();

    if (profileError || !profile) {
      return next(new AppError('User profile not found in public.users.', 403, 'PROFILE_MISSING'));
    }
    if (!profile.is_active) {
      return next(new AppError('Account is currently inactive.', 403, 'ACCOUNT_INACTIVE'));
    }

    req.supabaseAdmin = supabase;
    req.accessToken = token;
    req.user = profile;
    return next();
  } catch (err) {
    return next(err);
  }
}

export function requireRole(...allowedRoles) {
  return (req, _res, next) => {
    if (!req.user || !allowedRoles.includes(req.user.role)) {
      return next(
        new AppError(
          `Forbidden: requires role ${allowedRoles.join(' or ')}.`,
          403,
          'FORBIDDEN_ROLE'
        )
      );
    }
    return next();
  };
}
