import { createClient } from '@supabase/supabase-js';
import { getEnvConfig } from './env.js';

let cachedAdminClient = null;
let cachedUrl = '';
let cachedKey = '';

export function isSupabaseConfigured() {
  const { supabaseUrl, supabaseAnonKey, supabaseServiceRoleKey } = getEnvConfig();
  return Boolean(
    supabaseUrl &&
      supabaseAnonKey &&
      supabaseServiceRoleKey &&
      !supabaseUrl.includes('your-project-ref')
  );
}

/**
 * Server-only Supabase client using service_role key. Never expose to frontend.
 */
export function getSupabaseAdmin() {
  if (!isSupabaseConfigured()) {
    return null;
  }
  const { supabaseUrl, supabaseServiceRoleKey } = getEnvConfig();
  if (!cachedAdminClient || cachedUrl !== supabaseUrl || cachedKey !== supabaseServiceRoleKey) {
    cachedUrl = supabaseUrl;
    cachedKey = supabaseServiceRoleKey;
    cachedAdminClient = createClient(supabaseUrl, supabaseServiceRoleKey, {
      auth: {
        autoRefreshToken: false,
        persistSession: false,
      },
    });
  }
  return cachedAdminClient;
}

/**
 * Request-scoped Supabase client forwarding a user's JWT for RLS-enforced actions.
 */
export function createSupabaseUserClient(accessToken = '') {
  const { supabaseUrl, supabaseAnonKey } = getEnvConfig();
  if (!supabaseUrl || !supabaseAnonKey) {
    return null;
  }
  return createClient(supabaseUrl, supabaseAnonKey, {
    global: {
      headers: accessToken ? { Authorization: `Bearer ${accessToken}` } : {},
    },
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  });
}
