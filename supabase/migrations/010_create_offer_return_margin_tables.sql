-- ============================================================================
-- 010_create_offer_return_margin_tables.sql
-- FreshCart (Section 5 Schema): Returns/Replacements, Offers/Discounts, Margins
-- ============================================================================

-- 24. returns_replacements
CREATE TABLE IF NOT EXISTS public.returns_replacements (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id UUID NOT NULL REFERENCES public.orders(id) ON DELETE CASCADE,
  order_item_id UUID REFERENCES public.order_items(id) ON DELETE CASCADE,
  customer_id UUID NOT NULL REFERENCES public.users(user_id) ON DELETE RESTRICT,
  request_type VARCHAR(20) NOT NULL CHECK (request_type IN ('return', 'replace')),
  status VARCHAR(20) NOT NULL DEFAULT 'requested'
    CHECK (status IN ('requested', 'approved', 'completed', 'rejected')),
  reason VARCHAR(255) NOT NULL,
  note TEXT,
  refund_amount NUMERIC(10, 2) NOT NULL DEFAULT 0 CHECK (refund_amount >= 0),
  restocked BOOLEAN NOT NULL DEFAULT FALSE,
  requested_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  resolved_at TIMESTAMPTZ
);

CREATE INDEX IF NOT EXISTS idx_returns_replacements_order
  ON public.returns_replacements (order_id, status);
CREATE INDEX IF NOT EXISTS idx_returns_replacements_customer
  ON public.returns_replacements (customer_id, requested_at DESC);

-- 25. offers_discounts
CREATE TABLE IF NOT EXISTS public.offers_discounts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  code VARCHAR(50) UNIQUE,
  title VARCHAR(150) NOT NULL,
  scope VARCHAR(20) NOT NULL CHECK (scope IN ('platform', 'category', 'shop', 'product')),
  shop_id UUID REFERENCES public.shops(shop_id) ON DELETE CASCADE,
  category_id UUID REFERENCES public.categories(category_id) ON DELETE CASCADE,
  master_product_id UUID REFERENCES public.master_products(master_products_id) ON DELETE CASCADE,
  discount_type VARCHAR(20) NOT NULL CHECK (discount_type IN ('percent', 'flat')),
  discount_value NUMERIC(10, 2) NOT NULL CHECK (discount_value > 0),
  min_order_amount NUMERIC(10, 2) NOT NULL DEFAULT 0 CHECK (min_order_amount >= 0),
  starts_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  ends_at TIMESTAMPTZ NOT NULL,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CHECK (ends_at > starts_at)
);

CREATE INDEX IF NOT EXISTS idx_offers_discounts_active
  ON public.offers_discounts (is_active, scope, starts_at, ends_at);

-- 26. margin_configs
CREATE TABLE IF NOT EXISTS public.margin_configs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  category_id UUID UNIQUE REFERENCES public.categories(category_id) ON DELETE CASCADE,
  platform_percent NUMERIC(5, 2) NOT NULL DEFAULT 0 CHECK (platform_percent BETWEEN 0 AND 100),
  shopkeeper_percent NUMERIC(5, 2) NOT NULL DEFAULT 0 CHECK (shopkeeper_percent BETWEEN 0 AND 100),
  delivery_percent NUMERIC(5, 2) NOT NULL DEFAULT 0 CHECK (delivery_percent BETWEEN 0 AND 100),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CHECK (platform_percent + shopkeeper_percent + delivery_percent = 100.00)
);

-- Enforce a single global default row where category_id IS NULL
CREATE UNIQUE INDEX IF NOT EXISTS uq_margin_global_default
  ON public.margin_configs ((1))
  WHERE category_id IS NULL;

DROP TRIGGER IF EXISTS trg_margin_configs_updated_at ON public.margin_configs;
CREATE TRIGGER trg_margin_configs_updated_at
  BEFORE UPDATE ON public.margin_configs
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();
