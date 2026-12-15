import { getSupabaseAdmin, isSupabaseConfigured } from '../config/supabase.js';

/**
 * Ensures Supabase credentials are configured before running DB-backed routes.
 */
export function requireSupabase(req, res, next) {
  const supabase = getSupabaseAdmin();
  if (!isSupabaseConfigured() || !supabase) {
    return res.status(503).json({
      error: 'Supabase is not configured yet. Add SUPABASE_URL, SUPABASE_ANON_KEY, and SUPABASE_SERVICE_ROLE_KEY in server/.env.',
    });
  }
  req.supabaseAdmin = supabase;
  return next();
}

/**
 * Verifies the Bearer Supabase Auth JWT and attaches user profile from public.users.
 */
export async function requireAuth(req, res, next) {
  const authHeader = req.headers.authorization || '';
  const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';

  if (!token) {
    return res.status(401).json({ error: 'Missing Authorization Bearer token.' });
  }

  const supabase = getSupabaseAdmin();
  if (!supabase) {
    return res.status(503).json({ error: 'Supabase is not configured yet.' });
  }

  try {
    const { data: authData, error: authError } = await supabase.auth.getUser(token);
    if (authError || !authData?.user) {
      return res.status(401).json({ error: 'Invalid or expired authentication token.' });
    }

    const { data: profile, error: profileError } = await supabase
      .from('users')
      .select('user_id, username, fullname, email, phone, role, pincode, is_active')
      .eq('user_id', authData.user.id)
      .single();

    if (profileError || !profile) {
      return res.status(403).json({ error: 'User profile not found in public.users.' });
    }
    if (!profile.is_active) {
      return res.status(403).json({ error: 'Account is currently inactive.' });
    }

    req.supabaseAdmin = supabase;
    req.accessToken = token;
    req.user = profile;
    return next();
  } catch (err) {
    return next(err);
  }
}

/**
 * Restricts route access to users matching one of the allowed roles.
 */
export function requireRole(...allowedRoles) {
  return (req, res, next) => {
    if (!req.user || !allowedRoles.includes(req.user.role)) {
      return res.status(403).json({
        error: `Forbidden: requires role ${allowedRoles.join(' or ')}.`,
      });
    }
    return next();
  };
}
