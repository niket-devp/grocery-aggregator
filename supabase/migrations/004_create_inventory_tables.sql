-- ============================================================================
-- 004_create_inventory_tables.sql
-- FreshCart (Section 5 Schema): Shop Products, Permissions, Product Requests,
-- Price Ceiling Guard, and 1-Level Pincode Lowest-Price Lookup
-- ============================================================================

-- 9. shop_products
CREATE TABLE IF NOT EXISTS public.shop_products (
  shop_products_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  shop_id UUID NOT NULL REFERENCES public.shops(shop_id) ON DELETE CASCADE,
  master_products_id UUID NOT NULL REFERENCES public.master_products(master_products_id) ON DELETE RESTRICT,
  quantity VARCHAR(40) NOT NULL,
  mrp NUMERIC(10, 2) NOT NULL CHECK (mrp > 0),
  discount NUMERIC(10, 2) NOT NULL DEFAULT 0 CHECK (discount >= 0),
  stock INTEGER NOT NULL DEFAULT 0 CHECK (stock >= 0),
  reserved_stock INTEGER NOT NULL DEFAULT 0 CHECK (reserved_stock >= 0),
  min_stock INTEGER NOT NULL DEFAULT 5 CHECK (min_stock >= 0),
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (shop_id, master_products_id, quantity)
);

CREATE INDEX IF NOT EXISTS idx_shop_products_shop_active
  ON public.shop_products (shop_id, is_active);
CREATE INDEX IF NOT EXISTS idx_shop_products_master
  ON public.shop_products (master_products_id, is_active);
CREATE INDEX IF NOT EXISTS idx_shop_products_stock
  ON public.shop_products (shop_id, stock);

DROP TRIGGER IF EXISTS trg_shop_products_updated_at ON public.shop_products;
CREATE TRIGGER trg_shop_products_updated_at
  BEFORE UPDATE ON public.shop_products
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

-- Ensure effective selling price (mrp - discount) is positive and does not exceed master MRP
CREATE OR REPLACE FUNCTION public.validate_shop_product_pricing()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
DECLARE
  v_master_mrp NUMERIC(10, 2);
BEGIN
  IF NEW.mrp - NEW.discount <= 0 THEN
    RAISE EXCEPTION 'Effective price (mrp % - discount %) must be greater than 0',
      NEW.mrp, NEW.discount;
  END IF;

  SELECT mrp INTO v_master_mrp
  FROM public.master_products
  WHERE master_products_id = NEW.master_products_id;

  IF v_master_mrp IS NOT NULL AND (NEW.mrp - NEW.discount) > v_master_mrp THEN
    RAISE EXCEPTION 'Shop selling price (%) cannot exceed master product MRP (%)',
      (NEW.mrp - NEW.discount), v_master_mrp;
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_validate_shop_product_pricing ON public.shop_products;
CREATE TRIGGER trg_validate_shop_product_pricing
  BEFORE INSERT OR UPDATE OF mrp, discount, master_products_id ON public.shop_products
  FOR EACH ROW
  EXECUTE FUNCTION public.validate_shop_product_pricing();

-- 11. shop_product_permissions
CREATE TABLE IF NOT EXISTS public.shop_product_permissions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  shop_id UUID NOT NULL REFERENCES public.shops(shop_id) ON DELETE CASCADE,
  master_product_id UUID NOT NULL REFERENCES public.master_products(master_products_id) ON DELETE CASCADE,
  status VARCHAR(20) NOT NULL DEFAULT 'pending'
    CHECK (status IN ('pending', 'approved', 'rejected')),
  reviewed_by UUID REFERENCES public.users(user_id) ON DELETE SET NULL,
  reviewed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (shop_id, master_product_id)
);

CREATE INDEX IF NOT EXISTS idx_shop_product_permissions_shop_status
  ON public.shop_product_permissions (shop_id, status);

-- 12. product_requests
CREATE TABLE IF NOT EXISTS public.product_requests (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  shop_id UUID NOT NULL REFERENCES public.shops(shop_id) ON DELETE CASCADE,
  product_name VARCHAR(160) NOT NULL,
  category_id UUID NOT NULL REFERENCES public.categories(category_id) ON DELETE RESTRICT,
  unit_label VARCHAR(40) NOT NULL,
  proposed_mrp NUMERIC(10, 2) NOT NULL CHECK (proposed_mrp > 0),
  proposed_discount NUMERIC(10, 2) NOT NULL DEFAULT 0 CHECK (proposed_discount >= 0),
  image_url TEXT,
  notes TEXT NOT NULL DEFAULT '',
  status VARCHAR(20) NOT NULL DEFAULT 'pending'
    CHECK (status IN ('pending', 'approved', 'rejected')),
  reviewed_by UUID REFERENCES public.users(user_id) ON DELETE SET NULL,
  reviewed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_product_requests_shop_status
  ON public.product_requests (shop_id, status);

-- Lowest-price storefront query for p_pincode with strictly 1-level nearest-pincode fallback.
-- Step A: Checks shops inside p_pincode first.
-- Step B: Only if a master product has NO active offer in p_pincode, checks direct rows in
--         pincode_neighbors (source_pincode = p_pincode) without recursive chaining.
CREATE OR REPLACE FUNCTION public.get_storefront_products_by_pincode(p_pincode VARCHAR(10))
RETURNS TABLE (
  shop_products_id UUID,
  master_products_id UUID,
  name VARCHAR,
  category_slug VARCHAR,
  category_name VARCHAR,
  category_type VARCHAR,
  unit VARCHAR,
  selling_price NUMERIC,
  mrp NUMERIC,
  discount NUMERIC,
  stock INTEGER,
  shop_id UUID,
  shop_name VARCHAR,
  shop_pincode VARCHAR,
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
        FROM public.product_pincode_rules r_blk
        WHERE r_blk.master_products_id = mp.master_products_id
          AND r_blk.pincode = p_pincode
          AND r_blk.access_type = 'blocked'
      )
      AND (
        NOT EXISTS (
          SELECT 1
          FROM public.product_pincode_rules r_allow
          WHERE r_allow.master_products_id = mp.master_products_id
            AND r_allow.access_type = 'allowed'
        )
        OR EXISTS (
          SELECT 1
          FROM public.product_pincode_rules r_allow
          WHERE r_allow.master_products_id = mp.master_products_id
            AND r_allow.pincode = p_pincode
            AND r_allow.access_type = 'allowed'
        )
      )
  ),
  exact_matches AS (
    SELECT DISTINCT ON (em.master_products_id)
      sp.shop_products_id,
      em.master_products_id,
      em.name,
      c.slug AS category_slug,
      c.name AS category_name,
      c.type AS category_type,
      sp.quantity AS unit,
      (sp.mrp - sp.discount) AS selling_price,
      em.mrp,
      sp.discount,
      sp.stock,
      s.shop_id,
      s.shop_name,
      s.pincode AS shop_pincode,
      FALSE AS is_nearest_fallback,
      0::NUMERIC AS distance_km,
      em.image_url
    FROM eligible_master em
    JOIN public.categories c ON c.category_id = em.category_id
    JOIN public.shop_products sp ON sp.master_products_id = em.master_products_id AND sp.is_active = TRUE
    JOIN public.shops s ON s.shop_id = sp.shop_id
    WHERE s.pincode = p_pincode
      AND s.status = 'active'
      AND s.is_accepting_orders = TRUE
    ORDER BY em.master_products_id, (sp.stock > 0) DESC, (sp.mrp - sp.discount) ASC
  ),
  nearest_fallback AS (
    SELECT DISTINCT ON (em.master_products_id)
      sp.shop_products_id,
      em.master_products_id,
      em.name,
      c.slug AS category_slug,
      c.name AS category_name,
      c.type AS category_type,
      sp.quantity AS unit,
      (sp.mrp - sp.discount) AS selling_price,
      em.mrp,
      sp.discount,
      sp.stock,
      s.shop_id,
      s.shop_name,
      s.pincode AS shop_pincode,
      TRUE AS is_nearest_fallback,
      pn.distance_km,
      em.image_url
    FROM eligible_master em
    JOIN public.categories c ON c.category_id = em.category_id
    JOIN public.shop_products sp ON sp.master_products_id = em.master_products_id AND sp.is_active = TRUE
    JOIN public.shops s ON s.shop_id = sp.shop_id
    JOIN public.pincode_neighbors pn
      ON pn.source_pincode = p_pincode
      AND pn.nearest_pincode = s.pincode
      AND pn.is_active = TRUE
    WHERE s.status = 'active'
      AND s.is_accepting_orders = TRUE
      AND NOT EXISTS (
        SELECT 1 FROM exact_matches ex WHERE ex.master_products_id = em.master_products_id
      )
    ORDER BY em.master_products_id, (sp.stock > 0) DESC, (sp.mrp - sp.discount) ASC, pn.priority_rank ASC, pn.distance_km ASC
  )
  SELECT * FROM exact_matches
  UNION ALL
  SELECT * FROM nearest_fallback
  ORDER BY is_nearest_fallback ASC, selling_price ASC;
$$;
