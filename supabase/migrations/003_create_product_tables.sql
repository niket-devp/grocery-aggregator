-- ============================================================================
-- 003_create_product_tables.sql
-- FreshCart (Section 5 Schema): Categories, Master Products,
-- Pincode Access Rules, and 1-Level Nearest-Pincode Fallback Mapping
-- ============================================================================

-- 5. categories
CREATE TABLE IF NOT EXISTS public.categories (
  category_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  slug VARCHAR(80) UNIQUE,
  type VARCHAR(100) NOT NULL,
  name VARCHAR(150) NOT NULL UNIQUE,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_categories_type_active ON public.categories (type, is_active);

DROP TRIGGER IF EXISTS trg_categories_updated_at ON public.categories;
CREATE TRIGGER trg_categories_updated_at
  BEFORE UPDATE ON public.categories
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

-- 6. master_products
CREATE TABLE IF NOT EXISTS public.master_products (
  master_products_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  category_id UUID NOT NULL REFERENCES public.categories(category_id) ON DELETE RESTRICT,
  name VARCHAR(160) NOT NULL UNIQUE,
  unit VARCHAR(40) NOT NULL,
  mrp NUMERIC(10, 2) NOT NULL CHECK (mrp > 0),
  threshold INTEGER NOT NULL DEFAULT 5 CHECK (threshold >= 0),
  description TEXT,
  image_url TEXT,
  status VARCHAR(20) NOT NULL DEFAULT 'active'
    CHECK (status IN ('active', 'inactive')),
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

-- 7. product_pincode_rules
CREATE TABLE IF NOT EXISTS public.product_pincode_rules (
  product_pincode_rules_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  master_products_id UUID NOT NULL REFERENCES public.master_products(master_products_id) ON DELETE CASCADE,
  pincode VARCHAR(10) NOT NULL CHECK (pincode ~ '^\d{6,10}$'),
  access_type VARCHAR(20) NOT NULL CHECK (access_type IN ('allowed', 'blocked')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (master_products_id, pincode)
);

CREATE INDEX IF NOT EXISTS idx_product_pincode_rules_pin
  ON public.product_pincode_rules (pincode, access_type);
CREATE INDEX IF NOT EXISTS idx_product_pincode_rules_product
  ON public.product_pincode_rules (master_products_id, access_type);

DROP TRIGGER IF EXISTS trg_product_pincode_rules_updated_at ON public.product_pincode_rules;
CREATE TRIGGER trg_product_pincode_rules_updated_at
  BEFORE UPDATE ON public.product_pincode_rules
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

-- 8. pincode_neighbors (Strictly 1-level current -> nearest pincode lookup)
CREATE TABLE IF NOT EXISTS public.pincode_neighbors (
  pincode_neighbors_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  source_pincode VARCHAR(10) NOT NULL CHECK (source_pincode ~ '^\d{6,10}$'),
  nearest_pincode VARCHAR(10) NOT NULL CHECK (nearest_pincode ~ '^\d{6,10}$'),
  distance_km NUMERIC(6, 2) NOT NULL DEFAULT 2.50 CHECK (distance_km > 0),
  priority_rank SMALLINT NOT NULL DEFAULT 1 CHECK (priority_rank >= 1),
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CHECK (source_pincode <> nearest_pincode),
  UNIQUE (source_pincode, nearest_pincode)
);

CREATE INDEX IF NOT EXISTS idx_pincode_neighbors_source
  ON public.pincode_neighbors (source_pincode, is_active, priority_rank, distance_km);
