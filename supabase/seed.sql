-- ============================================================================
-- seed.sql
-- FreshCart Initial Seed Data (Safe & Idempotent for Supabase SQL Editor)
-- Seeds Categories, Master Products, Pincode Rules, 1-Level Pincode Neighbors,
-- Global + Category Margins, and Sample Offer.
-- ============================================================================

-- 1. Categories
INSERT INTO public.categories (slug, type, name, is_active)
VALUES
  ('dairy', 'Fresh items', 'Dairy & Bakery', TRUE),
  ('fruits', 'Fresh items', 'Fruits & Veg', TRUE),
  ('staples', 'Cooking/Kitchen items', 'Staples & Grains', TRUE),
  ('beverages', 'Fresh items', 'Beverages', TRUE),
  ('household', 'House hold', 'Household & Cleaning', TRUE)
ON CONFLICT (name) DO NOTHING;

-- 2. Master Products
INSERT INTO public.master_products (category_id, name, unit, mrp, threshold, description, status)
SELECT c.category_id, v.name, v.unit, v.mrp, v.threshold, v.description, 'active'
FROM (
  VALUES
    ('Dairy & Bakery', 'Organic Farm Milk', '1 L', 72.00, 8, 'Pure A2 farm-fresh milk delivered chilled every morning.'),
    ('Dairy & Bakery', 'Farm Fresh Brown Eggs', '6 pcs', 65.00, 8, 'Free-range brown eggs rich in protein and omega-3.'),
    ('Dairy & Bakery', 'Whole Wheat Brown Bread', '400 g', 52.00, 6, '100% whole wheat freshly baked sandwich loaf.'),
    ('Fruits & Veg', 'Fresh Shimla Apples', '1 kg', 180.00, 10, 'Crisp Himalayan apples hand-picked for sweetness.'),
    ('Fruits & Veg', 'Organic Baby Spinach', '250 g', 45.00, 5, 'Washed, pesticide-free tender baby spinach leaves.'),
    ('Staples & Grains', 'Basmati Rice Premium', '5 kg', 560.00, 5, 'Extra-long aged aromatic basmati grains.'),
    ('Staples & Grains', 'Cold Pressed Mustard Oil', '1 L', 210.00, 6, 'Traditional kachi ghani mustard oil for everyday cooking.'),
    ('Beverages', 'Cold Pressed Orange Juice', '500 ml', 110.00, 6, '100% Valencia orange juice with no added sugar.'),
    ('Beverages', 'Assam Masala Tea', '250 g', 160.00, 5, 'Strong CTC Assam tea blended with aromatic whole spices.'),
    ('Household & Cleaning', 'Eco Dishwash Liquid', '750 ml', 145.00, 6, 'Plant-derived citrus dishwash gel gentle on hands.')
) AS v(category_name, name, unit, mrp, threshold, description)
JOIN public.categories c ON c.name = v.category_name
ON CONFLICT (name) DO NOTHING;

-- 3. Product Pincode Rules (Allowed / Blocked)
INSERT INTO public.product_pincode_rules (master_products_id, pincode, access_type)
SELECT mp.master_products_id, v.pincode, v.access_type
FROM (
  VALUES
    ('Organic Farm Milk', '411001', 'allowed'),
    ('Organic Farm Milk', '400001', 'allowed'),
    ('Fresh Shimla Apples', '411001', 'allowed'),
    ('Fresh Shimla Apples', '400001', 'blocked'),
    ('Basmati Rice Premium', '411001', 'allowed'),
    ('Basmati Rice Premium', '400001', 'allowed'),
    ('Cold Pressed Orange Juice', '411001', 'allowed'),
    ('Cold Pressed Orange Juice', '400001', 'blocked')
) AS v(product_name, pincode, access_type)
JOIN public.master_products mp ON mp.name = v.product_name
ON CONFLICT (master_products_id, pincode) DO NOTHING;

-- 4. 1-Level Nearest-Pincode Fallback Mapping
-- Checks current pincode first; falls back strictly 1 hop to direct neighbors below.
INSERT INTO public.pincode_neighbors (source_pincode, nearest_pincode, distance_km, priority_rank, is_active)
VALUES
  ('411001', '411004', 2.40, 1, TRUE),
  ('411004', '411001', 2.40, 1, TRUE),
  ('411001', '411038', 4.10, 2, TRUE),
  ('411038', '411001', 4.10, 1, TRUE),
  ('400001', '400005', 2.80, 1, TRUE),
  ('400005', '400001', 2.80, 1, TRUE)
ON CONFLICT (source_pincode, nearest_pincode) DO NOTHING;

-- 5. Global & Category-Wise Margins (Every split totals 100.00%)
INSERT INTO public.margin_configs (category_id, platform_percent, shopkeeper_percent, delivery_percent)
SELECT NULL, 10.00, 80.00, 10.00
WHERE NOT EXISTS (
  SELECT 1 FROM public.margin_configs WHERE category_id IS NULL
);

INSERT INTO public.margin_configs (category_id, platform_percent, shopkeeper_percent, delivery_percent)
SELECT c.category_id, v.platform_percent, v.shopkeeper_percent, v.delivery_percent
FROM (
  VALUES
    ('Dairy & Bakery', 8.00, 82.00, 10.00),
    ('Fruits & Veg', 12.00, 78.00, 10.00),
    ('Staples & Grains', 6.00, 84.00, 10.00),
    ('Beverages', 15.00, 75.00, 10.00)
) AS v(category_name, platform_percent, shopkeeper_percent, delivery_percent)
JOIN public.categories c ON c.name = v.category_name
ON CONFLICT (category_id) DO NOTHING;

-- 6. Sample Platform Offer
INSERT INTO public.offers_discounts (
  code,
  title,
  scope,
  discount_type,
  discount_value,
  min_order_amount,
  starts_at,
  ends_at,
  is_active
)
VALUES (
  'FRESH50',
  'Flat ₹50 off on orders above ₹499',
  'platform',
  'flat',
  50.00,
  499.00,
  NOW() - INTERVAL '1 day',
  NOW() + INTERVAL '90 days',
  TRUE
)
ON CONFLICT (code) DO NOTHING;
