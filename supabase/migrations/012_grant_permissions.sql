-- ============================================================================
-- 012_grant_permissions.sql
-- FreshCart: Schema, Table, Sequence, and RPC Privileges for Supabase Roles
-- Required so PostgREST (anon, authenticated, service_role) can access tables
-- while Row Level Security (011_enable_rls_policies.sql) enforces row scope.
-- ============================================================================

GRANT USAGE ON SCHEMA public TO anon, authenticated, service_role;

-- Backend service_role gets full access (RLS bypassed by Supabase service_role)
GRANT ALL ON ALL TABLES IN SCHEMA public TO service_role;
GRANT ALL ON ALL SEQUENCES IN SCHEMA public TO service_role;
GRANT ALL ON ALL FUNCTIONS IN SCHEMA public TO service_role;

-- Ensure future tables/sequences/functions created by postgres also inherit grants
ALTER DEFAULT PRIVILEGES FOR ROLE postgres IN SCHEMA public
  GRANT ALL ON TABLES TO service_role;
ALTER DEFAULT PRIVILEGES FOR ROLE postgres IN SCHEMA public
  GRANT ALL ON SEQUENCES TO service_role;
ALTER DEFAULT PRIVILEGES FOR ROLE postgres IN SCHEMA public
  GRANT ALL ON FUNCTIONS TO service_role;

-- Public storefront read access for anonymous visitors (scoped by RLS)
GRANT SELECT ON
  public.categories,
  public.master_products,
  public.product_pincode_rules,
  public.pincode_neighbors,
  public.shop_products,
  public.shops,
  public.product_ratings,
  public.offers_discounts
TO anon;

-- Authenticated users get table privileges (strictly constrained per row by RLS)
GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO authenticated;
GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO authenticated;

-- Explicit RPC execute grants
GRANT EXECUTE ON FUNCTION public.get_storefront_products_by_pincode(VARCHAR)
  TO anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.accept_shop_order(UUID)
  TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.is_admin()
  TO anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.current_shop_id()
  TO anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.current_delivery_partner_id()
  TO anon, authenticated, service_role;
