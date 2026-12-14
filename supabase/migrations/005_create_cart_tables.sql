-- ============================================================================
-- 005_create_cart_tables.sql
-- FreshCart: Persistent Multi-Shop Shopping Cart
-- ============================================================================

-- 8. Shopping Cart (Supports items from multiple shops in a single customer cart)
CREATE TABLE IF NOT EXISTS public.cart_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  customer_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  shop_product_id UUID NOT NULL REFERENCES public.shop_products(id) ON DELETE CASCADE,
  quantity INTEGER NOT NULL DEFAULT 1 CHECK (quantity > 0),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (customer_id, shop_product_id)
);

CREATE INDEX IF NOT EXISTS idx_cart_items_customer ON public.cart_items (customer_id);
CREATE INDEX IF NOT EXISTS idx_cart_items_shop_product ON public.cart_items (shop_product_id);

DROP TRIGGER IF EXISTS trg_cart_items_updated_at ON public.cart_items;
CREATE TRIGGER trg_cart_items_updated_at
  BEFORE UPDATE ON public.cart_items
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();
