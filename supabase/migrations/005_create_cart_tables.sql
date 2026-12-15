-- ============================================================================
-- 005_create_cart_tables.sql
-- FreshCart (Section 5 Schema): Cart and Multi-Shop Cart Items
-- ============================================================================

-- 13. cart
CREATE TABLE IF NOT EXISTS public.cart (
  cart_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  customer_id UUID NOT NULL UNIQUE REFERENCES public.users(user_id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

DROP TRIGGER IF EXISTS trg_cart_updated_at ON public.cart;
CREATE TRIGGER trg_cart_updated_at
  BEFORE UPDATE ON public.cart
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

-- 14. cart_items
CREATE TABLE IF NOT EXISTS public.cart_items (
  cart_items_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  cart_id UUID NOT NULL REFERENCES public.cart(cart_id) ON DELETE CASCADE,
  customer_id UUID NOT NULL REFERENCES public.users(user_id) ON DELETE CASCADE,
  shop_product_id UUID NOT NULL REFERENCES public.shop_products(shop_products_id) ON DELETE CASCADE,
  quantity INTEGER NOT NULL DEFAULT 1 CHECK (quantity > 0),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (cart_id, shop_product_id)
);

CREATE INDEX IF NOT EXISTS idx_cart_items_customer ON public.cart_items (customer_id);
CREATE INDEX IF NOT EXISTS idx_cart_items_shop_product ON public.cart_items (shop_product_id);

DROP TRIGGER IF EXISTS trg_cart_items_updated_at ON public.cart_items;
CREATE TRIGGER trg_cart_items_updated_at
  BEFORE UPDATE ON public.cart_items
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();
