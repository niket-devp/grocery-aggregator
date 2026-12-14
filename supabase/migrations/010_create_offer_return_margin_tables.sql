-- ============================================================================
-- 010_create_offer_return_margin_tables.sql
-- FreshCart: Offers & Discounts, Returns & Replacements, Platform Margins
-- ============================================================================

-- 17. Returns and Replacements (Supports both order-level and item-level requests)
CREATE TABLE IF NOT EXISTS public.returns_replacements (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id UUID NOT NULL REFERENCES public.orders(id) ON DELETE CASCADE,
  order_item_id UUID REFERENCES public.order_items(id) ON DELETE CASCADE,
  customer_id UUID NOT NULL REFERENCES public.users(id) ON DELETE RESTRICT,
  request_type public.resolution_type NOT NULL,
  status public.resolution_status_type NOT NULL DEFAULT 'requested',
  reason VARCHAR(160) NOT NULL,
  note TEXT NOT NULL DEFAULT '',
  requested_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  resolved_at TIMESTAMPTZ,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_returns_replacements_order
  ON public.returns_replacements (order_id, status);
CREATE INDEX IF NOT EXISTS idx_returns_replacements_customer
  ON public.returns_replacements (customer_id, requested_at DESC);

DROP TRIGGER IF EXISTS trg_returns_replacements_updated_at ON public.returns_replacements;
CREATE TRIGGER trg_returns_replacements_updated_at
  BEFORE UPDATE ON public.returns_replacements
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

-- 18. Offers and Discounts
CREATE TABLE IF NOT EXISTS public.offers_discounts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  code VARCHAR(40) UNIQUE,
  title VARCHAR(140) NOT NULL,
  scope public.offer_scope_type NOT NULL DEFAULT 'shop',
  shop_id UUID REFERENCES public.shops(id) ON DELETE CASCADE,
  category_id UUID REFERENCES public.categories(id) ON DELETE CASCADE,
  master_product_id UUID REFERENCES public.master_products(id) ON DELETE CASCADE,
  discount_type public.discount_kind NOT NULL DEFAULT 'percent',
  discount_value NUMERIC(8, 2) NOT NULL CHECK (discount_value > 0),
  min_order_amount NUMERIC(10, 2) NOT NULL DEFAULT 0 CHECK (min_order_amount >= 0),
  starts_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  ends_at TIMESTAMPTZ NOT NULL,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CHECK (ends_at > starts_at)
);

CREATE INDEX IF NOT EXISTS idx_offers_discounts_active_window
  ON public.offers_discounts (is_active, scope, starts_at, ends_at);

DROP TRIGGER IF EXISTS trg_offers_discounts_updated_at ON public.offers_discounts;
CREATE TRIGGER trg_offers_discounts_updated_at
  BEFORE UPDATE ON public.offers_discounts
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

-- 19. Platform Commission and Margin Management (Global + Category-Wise Overrides)
CREATE TABLE IF NOT EXISTS public.margin_configs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  category_id UUID UNIQUE REFERENCES public.categories(id) ON DELETE CASCADE,
  platform_percent NUMERIC(5, 2) NOT NULL CHECK (platform_percent >= 0),
  shopkeeper_percent NUMERIC(5, 2) NOT NULL CHECK (shopkeeper_percent >= 0),
  delivery_percent NUMERIC(5, 2) NOT NULL CHECK (delivery_percent >= 0),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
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
