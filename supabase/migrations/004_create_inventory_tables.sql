-- ============================================================================
-- 004_create_inventory_tables.sql
-- FreshCart: Shop Permissions, Product Requests, Shop Products & Stock,
-- Price Ceiling Trigger, and 1-Level Pincode Lowest-Price Lookup Function
-- ============================================================================

-- 7A. Shop Selling Permission Requests for Master Products
CREATE TABLE IF NOT EXISTS public.shop_product_permissions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  shop_id UUID NOT NULL REFERENCES public.shops(id) ON DELETE CASCADE,
  master_product_id UUID NOT NULL REFERENCES public.master_products(id) ON DELETE CASCADE,
  status public.approval_status NOT NULL DEFAULT 'pending',
  reviewed_by UUID REFERENCES public.users(id) ON DELETE SET NULL,
  reviewed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (shop_id, master_product_id)
);

CREATE INDEX IF NOT EXISTS idx_shop_product_permissions_shop_status
  ON public.shop_product_permissions (shop_id, status);

-- 7B. Shopkeeper Requests for New Products Not Yet in Master Catalog
CREATE TABLE IF NOT EXISTS public.product_requests (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  shop_id UUID NOT NULL REFERENCES public.shops(id) ON DELETE CASCADE,
  product_name VARCHAR(160) NOT NULL,
  category_id UUID NOT NULL REFERENCES public.categories(id) ON DELETE RESTRICT,
  unit_label VARCHAR(40) NOT NULL,
  proposed_mrp NUMERIC(10, 2) NOT NULL CHECK (proposed_mrp > 0),
  notes TEXT NOT NULL DEFAULT '',
  status public.approval_status NOT NULL DEFAULT 'pending',
  reviewed_by UUID REFERENCES public.users(id) ON DELETE SET NULL,
  reviewed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_product_requests_shop_status
  ON public.product_requests (shop_id, status);

-- 7C. Shop Products & Inventory (Separated unit_quantity + unit)
CREATE TABLE IF NOT EXISTS public.shop_products (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  shop_id UUID NOT NULL REFERENCES public.shops(id) ON DELETE CASCADE,
  master_product_id UUID NOT NULL REFERENCES public.master_products(id) ON DELETE RESTRICT,
  unit_quantity NUMERIC(10, 2) NOT NULL CHECK (unit_quantity > 0),
  unit public.unit_measure NOT NULL,
  selling_price NUMERIC(10, 2) NOT NULL CHECK (selling_price > 0),
  discount_percent NUMERIC(5, 2) NOT NULL DEFAULT 0 CHECK (discount_percent BETWEEN 0 AND 90),
  stock INTEGER NOT NULL DEFAULT 0 CHECK (stock >= 0),
  reserved_stock INTEGER NOT NULL DEFAULT 0 CHECK (reserved_stock >= 0),
  low_stock_threshold INTEGER NOT NULL DEFAULT 5 CHECK (low_stock_threshold >= 0),
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (shop_id, master_product_id, unit_quantity, unit)
);

CREATE INDEX IF NOT EXISTS idx_shop_products_shop_active_price
  ON public.shop_products (shop_id, is_active, selling_price);
CREATE INDEX IF NOT EXISTS idx_shop_products_master_price
  ON public.shop_products (master_product_id, selling_price);
CREATE INDEX IF NOT EXISTS idx_shop_products_stock
  ON public.shop_products (shop_id, stock);

DROP TRIGGER IF EXISTS trg_shop_products_updated_at ON public.shop_products;
CREATE TRIGGER trg_shop_products_updated_at
  BEFORE UPDATE ON public.shop_products
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

-- Enforce selling_price <= master_products.mrp
CREATE OR REPLACE FUNCTION public.validate_shop_product_price()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
DECLARE
  v_mrp NUMERIC(10, 2);
BEGIN
  SELECT mrp INTO v_mrp
  FROM public.master_products
  WHERE id = NEW.master_product_id;

  IF v_mrp IS NOT NULL AND NEW.selling_price > v_mrp THEN
    RAISE EXCEPTION 'Selling price (%) cannot exceed master product MRP (%)',
      NEW.selling_price, v_mrp;
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_validate_shop_product_price ON public.shop_products;
CREATE TRIGGER trg_validate_shop_product_price
  BEFORE INSERT OR UPDATE OF selling_price, master_product_id ON public.shop_products
  FOR EACH ROW
  EXECUTE FUNCTION public.validate_shop_product_price();

-- Lowest-price storefront query for p_pincode with strictly 1-level nearest-pincode fallback.
-- 1) Checks shops in p_pincode first.
-- 2) Only if a master product has NO active offer in p_pincode, checks direct rows in
--    pincode_neighbors (source_pincode = p_pincode) without recursive nearest-of-nearest chaining.
CREATE OR REPLACE FUNCTION public.get_storefront_products_by_pincode(p_pincode CHAR(6))
RETURNS TABLE (
  shop_product_id UUID,
  master_product_id UUID,
  name VARCHAR,
  category_slug VARCHAR,
  category_name VARCHAR,
  unit_label TEXT,
  selling_price NUMERIC,
  mrp NUMERIC,
  discount_percent NUMERIC,
  stock INTEGER,
  shop_id UUID,
  shop_name VARCHAR,
  shop_pincode CHAR(6),
  is_nearest_fallback BOOLEAN,
  distance_km NUMERIC,
  image_url TEXT
)
LANGUAGE sql
STABLE
AS $$
  WITH eligible_master AS (
    SELECT mp.*
    FROM public.master_products mp
    WHERE mp.status = 'active'
      AND NOT EXISTS (
        SELECT 1
        FROM public.product_pincode_rules r_ban
        WHERE r_ban.master_product_id = mp.id
          AND r_ban.pincode = p_pincode
          AND r_ban.access_type = 'restricted'
      )
      AND (
        NOT EXISTS (
          SELECT 1
          FROM public.product_pincode_rules r_allow
          WHERE r_allow.master_product_id = mp.id
            AND r_allow.access_type = 'allowed'
        )
        OR EXISTS (
          SELECT 1
          FROM public.product_pincode_rules r_allow
          WHERE r_allow.master_product_id = mp.id
            AND r_allow.pincode = p_pincode
            AND r_allow.access_type = 'allowed'
        )
      )
  ),
  exact_matches AS (
    SELECT DISTINCT ON (em.id)
      sp.id AS shop_product_id,
      em.id AS master_product_id,
      em.name,
      c.slug AS category_slug,
      c.name AS category_name,
      CONCAT(REGEXP_REPLACE(sp.unit_quantity::TEXT, '\.?0+$', ''), ' ', sp.unit::TEXT) AS unit_label,
      sp.selling_price,
      em.mrp,
      sp.discount_percent,
      sp.stock,
      s.id AS shop_id,
      s.shop_name,
      s.pincode AS shop_pincode,
      FALSE AS is_nearest_fallback,
      0::NUMERIC AS distance_km,
      em.image_url
    FROM eligible_master em
    JOIN public.categories c ON c.id = em.category_id
    JOIN public.shop_products sp ON sp.master_product_id = em.id AND sp.is_active = TRUE
    JOIN public.shops s ON s.id = sp.shop_id
    WHERE s.pincode = p_pincode
      AND s.status = 'active'
      AND s.is_accepting_orders = TRUE
    ORDER BY em.id, (sp.stock > 0) DESC, sp.selling_price ASC
  ),
  nearest_fallback AS (
    SELECT DISTINCT ON (em.id)
      sp.id AS shop_product_id,
      em.id AS master_product_id,
      em.name,
      c.slug AS category_slug,
      c.name AS category_name,
      CONCAT(REGEXP_REPLACE(sp.unit_quantity::TEXT, '\.?0+$', ''), ' ', sp.unit::TEXT) AS unit_label,
      sp.selling_price,
      em.mrp,
      sp.discount_percent,
      sp.stock,
      s.id AS shop_id,
      s.shop_name,
      s.pincode AS shop_pincode,
      TRUE AS is_nearest_fallback,
      pn.distance_km,
      em.image_url
    FROM eligible_master em
    JOIN public.categories c ON c.id = em.category_id
    JOIN public.shop_products sp ON sp.master_product_id = em.id AND sp.is_active = TRUE
    JOIN public.shops s ON s.id = sp.shop_id
    JOIN public.pincode_neighbors pn
      ON pn.source_pincode = p_pincode
      AND pn.nearest_pincode = s.pincode
      AND pn.is_active = TRUE
    WHERE s.status = 'active'
      AND s.is_accepting_orders = TRUE
      AND NOT EXISTS (
        SELECT 1 FROM exact_matches ex WHERE ex.master_product_id = em.id
      )
    ORDER BY em.id, (sp.stock > 0) DESC, sp.selling_price ASC, pn.priority_rank ASC, pn.distance_km ASC
  )
  SELECT * FROM exact_matches
  UNION ALL
  SELECT * FROM nearest_fallback
  ORDER BY is_nearest_fallback ASC, selling_price ASC;
$$;
