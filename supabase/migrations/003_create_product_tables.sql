-- ============================================================================
-- 003_create_product_tables.sql
-- FreshCart: Categories, Master Products, Pincode Access Rules,
-- and 1-Level Nearest-Pincode Fallback Mapping
-- ============================================================================

-- 5. Product Categories
CREATE TABLE IF NOT EXISTS public.categories (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  slug VARCHAR(60) NOT NULL UNIQUE,
  name VARCHAR(100) NOT NULL UNIQUE,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 6A. Master Products (Admin-Controlled Catalog)
CREATE TABLE IF NOT EXISTS public.master_products (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  category_id UUID NOT NULL REFERENCES public.categories(id) ON DELETE RESTRICT,
  name VARCHAR(160) NOT NULL UNIQUE,
  default_unit VARCHAR(40) NOT NULL DEFAULT '1 kg',
  mrp NUMERIC(10, 2) NOT NULL CHECK (mrp > 0),
  low_stock_threshold INTEGER NOT NULL DEFAULT 10 CHECK (low_stock_threshold >= 0),
  description TEXT NOT NULL DEFAULT '',
  image_url TEXT NOT NULL DEFAULT '',
  status public.account_status NOT NULL DEFAULT 'active',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_master_products_category_status
  ON public.master_products (category_id, status);
CREATE INDEX IF NOT EXISTS idx_master_products_status
  ON public.master_products (status);

DROP TRIGGER IF EXISTS trg_master_products_updated_at ON public.master_products;
CREATE TRIGGER trg_master_products_updated_at
  BEFORE UPDATE ON public.master_products
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

-- 6B. Product Pincode Rules (Allow / Restrict selling per pincode)
CREATE TABLE IF NOT EXISTS public.product_pincode_rules (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  master_product_id UUID NOT NULL REFERENCES public.master_products(id) ON DELETE CASCADE,
  pincode CHAR(6) NOT NULL CHECK (pincode ~ '^\d{6}$'),
  access_type public.pincode_access_type NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (master_product_id, pincode)
);

CREATE INDEX IF NOT EXISTS idx_product_pincode_rules_pin
  ON public.product_pincode_rules (pincode, access_type);
CREATE INDEX IF NOT EXISTS idx_product_pincode_rules_product
  ON public.product_pincode_rules (master_product_id, access_type);

-- 6C. Pincode Neighbors (Strictly 1-Level Nearest-Pincode Fallback Mapping)
-- Note: Lookup checks current pincode first, then direct rows here (no multi-hop recursion).
CREATE TABLE IF NOT EXISTS public.pincode_neighbors (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  source_pincode CHAR(6) NOT NULL CHECK (source_pincode ~ '^\d{6}$'),
  nearest_pincode CHAR(6) NOT NULL CHECK (nearest_pincode ~ '^\d{6}$'),
  distance_km NUMERIC(5, 2) NOT NULL CHECK (distance_km > 0),
  priority_rank SMALLINT NOT NULL DEFAULT 1 CHECK (priority_rank >= 1),
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CHECK (source_pincode <> nearest_pincode),
  UNIQUE (source_pincode, nearest_pincode)
);

CREATE INDEX IF NOT EXISTS idx_pincode_neighbors_lookup
  ON public.pincode_neighbors (source_pincode, is_active, priority_rank, distance_km);
