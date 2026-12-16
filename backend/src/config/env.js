/**
 * Normalizes a Supabase URL so Data API suffixes like /rest/v1/ or trailing slashes
 * cleanly resolve to the project origin (e.g. https://ref.supabase.co).
 */
export function normalizeSupabaseUrl(rawUrl = '') {
  const trimmed = String(rawUrl).trim();
  if (!trimmed) return '';
  try {
    return new URL(trimmed).origin;
  } catch {
    return trimmed.replace(/\/+$/, '');
  }
}

export function getEnvConfig() {
  const rawOrigin = process.env.CLIENT_ORIGIN || 'http://localhost:3000,http://localhost:5173';
  const clientOrigins = rawOrigin
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean);

  return {
    port: Number(process.env.PORT) || 5000,
    clientOrigins,
    supabaseUrl: normalizeSupabaseUrl(process.env.SUPABASE_URL),
    supabaseAnonKey: String(process.env.SUPABASE_ANON_KEY || '').trim(),
    supabaseServiceRoleKey: String(process.env.SUPABASE_SERVICE_ROLE_KEY || '').trim(),
  };
}
