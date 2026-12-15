-- ============================================================================
-- 011_enable_rls_policies.sql
-- FreshCart (Section 5 Schema): Row Level Security Policies Across All 26 Tables
-- ============================================================================

-- SECURITY DEFINER helpers prevent recursive RLS lookups on users/shops/delivery_partners
CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.users u
    WHERE u.user_id = auth.uid()
      AND u.role = 'admin'
      AND u.is_active = TRUE
  );
$$;

CREATE OR REPLACE FUNCTION public.current_shop_id()
RETURNS UUID
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT s.shop_id
  FROM public.shops s
  WHERE s.user_id = auth.uid()
  LIMIT 1;
$$;

CREATE OR REPLACE FUNCTION public.current_delivery_partner_id()
RETURNS UUID
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT dp.id
  FROM public.delivery_partners dp
  WHERE dp.user_id = auth.uid()
  LIMIT 1;
$$;

-- Enable RLS across all 26 tables
ALTER TABLE public.users ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.customer_addresses ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.shops ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.documents ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.master_products ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.product_pincode_rules ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.pincode_neighbors ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.shop_products ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.shop_orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.shop_product_permissions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.product_requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.cart ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.cart_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.order_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.payments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.delivery_partners ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.delivery_assignments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.order_status_history ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.product_ratings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.stock_notify_requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.returns_replacements ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.offers_discounts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.margin_configs ENABLE ROW LEVEL SECURITY;

-- 1. users
DROP POLICY IF EXISTS users_select_own_or_admin ON public.users;
CREATE POLICY users_select_own_or_admin ON public.users
  FOR SELECT USING (user_id = auth.uid() OR public.is_admin());

DROP POLICY IF EXISTS users_insert_self ON public.users;
CREATE POLICY users_insert_self ON public.users
  FOR INSERT WITH CHECK (user_id = auth.uid() AND role = 'customer');

DROP POLICY IF EXISTS users_update_own_or_admin ON public.users;
CREATE POLICY users_update_own_or_admin ON public.users
  FOR UPDATE USING (user_id = auth.uid() OR public.is_admin())
  WITH CHECK (
    public.is_admin()
    OR (user_id = auth.uid() AND role = (SELECT u.role FROM public.users u WHERE u.user_id = auth.uid()))
  );

-- 2. customer_addresses
DROP POLICY IF EXISTS addresses_manage_own ON public.customer_addresses;
CREATE POLICY addresses_manage_own ON public.customer_addresses
  FOR ALL USING (user_id = auth.uid() OR public.is_admin())
  WITH CHECK (user_id = auth.uid() OR public.is_admin());

-- 3. shops
DROP POLICY IF EXISTS shops_read_public_active_or_owner ON public.shops;
CREATE POLICY shops_read_public_active_or_owner ON public.shops
  FOR SELECT USING (status = 'active' OR user_id = auth.uid() OR public.is_admin());

DROP POLICY IF EXISTS shops_insert_owner ON public.shops;
CREATE POLICY shops_insert_owner ON public.shops
  FOR INSERT WITH CHECK (user_id = auth.uid() OR public.is_admin());

DROP POLICY IF EXISTS shops_update_owner_or_admin ON public.shops;
CREATE POLICY shops_update_owner_or_admin ON public.shops
  FOR UPDATE USING (user_id = auth.uid() OR public.is_admin())
  WITH CHECK (user_id = auth.uid() OR public.is_admin());

DROP POLICY IF EXISTS shops_delete_admin ON public.shops;
CREATE POLICY shops_delete_admin ON public.shops
  FOR DELETE USING (public.is_admin());

-- 4. documents (polymorphic shop & delivery partner documents)
DROP POLICY IF EXISTS documents_manage_owner_or_admin ON public.documents;
CREATE POLICY documents_manage_owner_or_admin ON public.documents
  FOR ALL USING (
    public.is_admin()
    OR (documentable_type = 'shop' AND documentable_id = public.current_shop_id())
    OR (documentable_type = 'delivery_partner' AND documentable_id = public.current_delivery_partner_id())
  )
  WITH CHECK (
    public.is_admin()
    OR (documentable_type = 'shop' AND documentable_id = public.current_shop_id())
    OR (documentable_type = 'delivery_partner' AND documentable_id = public.current_delivery_partner_id())
  );

-- 5. categories
DROP POLICY IF EXISTS categories_read_active ON public.categories;
CREATE POLICY categories_read_active ON public.categories
  FOR SELECT USING (is_active = TRUE OR public.is_admin());

DROP POLICY IF EXISTS categories_admin_write ON public.categories;
CREATE POLICY categories_admin_write ON public.categories
  FOR ALL USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- 6, 7, 8. master_products, product_pincode_rules, pincode_neighbors
DROP POLICY IF EXISTS master_products_read ON public.master_products;
CREATE POLICY master_products_read ON public.master_products
  FOR SELECT USING (status = 'active' OR public.is_admin() OR public.current_shop_id() IS NOT NULL);

DROP POLICY IF EXISTS master_products_admin_write ON public.master_products;
CREATE POLICY master_products_admin_write ON public.master_products
  FOR ALL USING (public.is_admin())
  WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS pincode_rules_read ON public.product_pincode_rules;
CREATE POLICY pincode_rules_read ON public.product_pincode_rules
  FOR SELECT USING (TRUE);

DROP POLICY IF EXISTS pincode_rules_admin_write ON public.product_pincode_rules;
CREATE POLICY pincode_rules_admin_write ON public.product_pincode_rules
  FOR ALL USING (public.is_admin())
  WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS pincode_neighbors_read ON public.pincode_neighbors;
CREATE POLICY pincode_neighbors_read ON public.pincode_neighbors
  FOR SELECT USING (is_active = TRUE OR public.is_admin());

DROP POLICY IF EXISTS pincode_neighbors_admin_write ON public.pincode_neighbors;
CREATE POLICY pincode_neighbors_admin_write ON public.pincode_neighbors
  FOR ALL USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- 9, 11, 12. shop_products, shop_product_permissions, product_requests
DROP POLICY IF EXISTS shop_products_read ON public.shop_products;
CREATE POLICY shop_products_read ON public.shop_products
  FOR SELECT USING (is_active = TRUE OR shop_id = public.current_shop_id() OR public.is_admin());

DROP POLICY IF EXISTS shop_products_manage ON public.shop_products;
CREATE POLICY shop_products_manage ON public.shop_products
  FOR ALL USING (shop_id = public.current_shop_id() OR public.is_admin())
  WITH CHECK (shop_id = public.current_shop_id() OR public.is_admin());

DROP POLICY IF EXISTS shop_perms_select ON public.shop_product_permissions;
CREATE POLICY shop_perms_select ON public.shop_product_permissions
  FOR SELECT USING (shop_id = public.current_shop_id() OR public.is_admin());

DROP POLICY IF EXISTS shop_perms_insert ON public.shop_product_permissions;
CREATE POLICY shop_perms_insert ON public.shop_product_permissions
  FOR INSERT WITH CHECK (shop_id = public.current_shop_id() OR public.is_admin());

DROP POLICY IF EXISTS shop_perms_admin_update ON public.shop_product_permissions;
CREATE POLICY shop_perms_admin_update ON public.shop_product_permissions
  FOR UPDATE USING (public.is_admin())
  WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS product_reqs_select ON public.product_requests;
CREATE POLICY product_reqs_select ON public.product_requests
  FOR SELECT USING (shop_id = public.current_shop_id() OR public.is_admin());

DROP POLICY IF EXISTS product_reqs_insert ON public.product_requests;
CREATE POLICY product_reqs_insert ON public.product_requests
  FOR INSERT WITH CHECK (shop_id = public.current_shop_id() OR public.is_admin());

DROP POLICY IF EXISTS product_reqs_admin_update ON public.product_requests;
CREATE POLICY product_reqs_admin_update ON public.product_requests
  FOR UPDATE USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- 13 & 14. cart & cart_items
DROP POLICY IF EXISTS cart_own ON public.cart;
CREATE POLICY cart_own ON public.cart
  FOR ALL USING (customer_id = auth.uid())
  WITH CHECK (customer_id = auth.uid());

DROP POLICY IF EXISTS cart_items_own ON public.cart_items;
CREATE POLICY cart_items_own ON public.cart_items
  FOR ALL USING (customer_id = auth.uid())
  WITH CHECK (customer_id = auth.uid());

-- 10, 15, 16, 20. orders, shop_orders, order_items, order_status_history
DROP POLICY IF EXISTS orders_select_participants ON public.orders;
CREATE POLICY orders_select_participants ON public.orders
  FOR SELECT USING (
    customer_id = auth.uid()
    OR shop_id = public.current_shop_id()
    OR EXISTS (
      SELECT 1 FROM public.shop_orders so
      WHERE so.order_id = orders.id AND so.shop_id = public.current_shop_id()
    )
    OR EXISTS (
      SELECT 1 FROM public.delivery_assignments da
      WHERE da.order_id = orders.id AND da.delivery_partner_id = public.current_delivery_partner_id()
    )
    OR public.is_admin()
  );

DROP POLICY IF EXISTS orders_insert_customer ON public.orders;
CREATE POLICY orders_insert_customer ON public.orders
  FOR INSERT WITH CHECK (customer_id = auth.uid() OR public.is_admin());

DROP POLICY IF EXISTS orders_update_actors ON public.orders;
CREATE POLICY orders_update_actors ON public.orders
  FOR UPDATE USING (
    customer_id = auth.uid()
    OR shop_id = public.current_shop_id()
    OR EXISTS (
      SELECT 1 FROM public.delivery_assignments da
      WHERE da.order_id = orders.id AND da.delivery_partner_id = public.current_delivery_partner_id()
    )
    OR public.is_admin()
  );

DROP POLICY IF EXISTS shop_orders_select_participants ON public.shop_orders;
CREATE POLICY shop_orders_select_participants ON public.shop_orders
  FOR SELECT USING (
    shop_id = public.current_shop_id()
    OR EXISTS (
      SELECT 1 FROM public.orders o WHERE o.id = shop_orders.order_id AND o.customer_id = auth.uid()
    )
    OR EXISTS (
      SELECT 1 FROM public.delivery_assignments da
      WHERE da.shop_order_id = shop_orders.id AND da.delivery_partner_id = public.current_delivery_partner_id()
    )
    OR public.is_admin()
  );

DROP POLICY IF EXISTS shop_orders_insert_customer ON public.shop_orders;
CREATE POLICY shop_orders_insert_customer ON public.shop_orders
  FOR INSERT WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.orders o
      WHERE o.id = shop_orders.order_id AND (o.customer_id = auth.uid() OR public.is_admin())
    )
  );

DROP POLICY IF EXISTS shop_orders_update_shop_or_admin ON public.shop_orders;
CREATE POLICY shop_orders_update_shop_or_admin ON public.shop_orders
  FOR UPDATE USING (shop_id = public.current_shop_id() OR public.is_admin());

DROP POLICY IF EXISTS order_items_select_participants ON public.order_items;
CREATE POLICY order_items_select_participants ON public.order_items
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM public.orders o
      WHERE o.id = order_items.order_id
        AND (
          o.customer_id = auth.uid()
          OR o.shop_id = public.current_shop_id()
          OR EXISTS (
            SELECT 1 FROM public.delivery_assignments da
            WHERE da.order_id = o.id AND da.delivery_partner_id = public.current_delivery_partner_id()
          )
          OR public.is_admin()
        )
    )
  );

DROP POLICY IF EXISTS order_items_insert_customer ON public.order_items;
CREATE POLICY order_items_insert_customer ON public.order_items
  FOR INSERT WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.orders o
      WHERE o.id = order_items.order_id AND (o.customer_id = auth.uid() OR public.is_admin())
    )
  );

DROP POLICY IF EXISTS order_history_select_participants ON public.order_status_history;
CREATE POLICY order_history_select_participants ON public.order_status_history
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM public.orders o
      WHERE o.id = order_status_history.order_id
        AND (
          o.customer_id = auth.uid()
          OR o.shop_id = public.current_shop_id()
          OR EXISTS (
            SELECT 1 FROM public.delivery_assignments da
            WHERE da.order_id = o.id AND da.delivery_partner_id = public.current_delivery_partner_id()
          )
          OR public.is_admin()
        )
    )
  );

-- 17. payments
DROP POLICY IF EXISTS payments_select_own_or_admin ON public.payments;
CREATE POLICY payments_select_own_or_admin ON public.payments
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM public.orders o
      WHERE o.id = payments.order_id AND (o.customer_id = auth.uid() OR o.shop_id = public.current_shop_id())
    )
    OR public.is_admin()
  );

DROP POLICY IF EXISTS payments_insert_own ON public.payments;
CREATE POLICY payments_insert_own ON public.payments
  FOR INSERT WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.orders o
      WHERE o.id = payments.order_id AND (o.customer_id = auth.uid() OR public.is_admin())
    )
  );

-- 18 & 19. delivery_partners & delivery_assignments
DROP POLICY IF EXISTS dp_select_own_or_admin ON public.delivery_partners;
CREATE POLICY dp_select_own_or_admin ON public.delivery_partners
  FOR SELECT USING (user_id = auth.uid() OR public.is_admin());

DROP POLICY IF EXISTS dp_insert_self ON public.delivery_partners;
CREATE POLICY dp_insert_self ON public.delivery_partners
  FOR INSERT WITH CHECK (user_id = auth.uid() OR public.is_admin());

DROP POLICY IF EXISTS dp_update_own_or_admin ON public.delivery_partners;
CREATE POLICY dp_update_own_or_admin ON public.delivery_partners
  FOR UPDATE USING (user_id = auth.uid() OR public.is_admin())
  WITH CHECK (user_id = auth.uid() OR public.is_admin());

DROP POLICY IF EXISTS assignments_select_participants ON public.delivery_assignments;
CREATE POLICY assignments_select_participants ON public.delivery_assignments
  FOR SELECT USING (
    delivery_partner_id = public.current_delivery_partner_id()
    OR EXISTS (
      SELECT 1 FROM public.orders o
      WHERE o.id = delivery_assignments.order_id
        AND (o.customer_id = auth.uid() OR o.shop_id = public.current_shop_id())
    )
    OR public.is_admin()
  );

DROP POLICY IF EXISTS assignments_update_rider_or_admin ON public.delivery_assignments;
CREATE POLICY assignments_update_rider_or_admin ON public.delivery_assignments
  FOR UPDATE USING (delivery_partner_id = public.current_delivery_partner_id() OR public.is_admin());

-- 21, 22, 23. product_ratings, notifications, stock_notify_requests
DROP POLICY IF EXISTS ratings_read_all ON public.product_ratings;
CREATE POLICY ratings_read_all ON public.product_ratings
  FOR SELECT USING (TRUE);

DROP POLICY IF EXISTS ratings_manage_own ON public.product_ratings;
CREATE POLICY ratings_manage_own ON public.product_ratings
  FOR ALL USING (customer_id = auth.uid() OR public.is_admin())
  WITH CHECK (customer_id = auth.uid() OR public.is_admin());

DROP POLICY IF EXISTS notifications_own ON public.notifications;
CREATE POLICY notifications_own ON public.notifications
  FOR ALL USING (recipient_user_id = auth.uid() OR public.is_admin())
  WITH CHECK (public.is_admin() OR recipient_user_id = auth.uid());

DROP POLICY IF EXISTS stock_notify_own ON public.stock_notify_requests;
CREATE POLICY stock_notify_own ON public.stock_notify_requests
  FOR ALL USING (customer_id = auth.uid() OR public.is_admin())
  WITH CHECK (customer_id = auth.uid() OR public.is_admin());

-- 24, 25, 26. returns_replacements, offers_discounts, margin_configs
DROP POLICY IF EXISTS returns_select_participants ON public.returns_replacements;
CREATE POLICY returns_select_participants ON public.returns_replacements
  FOR SELECT USING (
    customer_id = auth.uid()
    OR EXISTS (
      SELECT 1 FROM public.orders o
      WHERE o.id = returns_replacements.order_id AND o.shop_id = public.current_shop_id()
    )
    OR public.is_admin()
  );

DROP POLICY IF EXISTS returns_insert_customer ON public.returns_replacements;
CREATE POLICY returns_insert_customer ON public.returns_replacements
  FOR INSERT WITH CHECK (customer_id = auth.uid() OR public.is_admin());

DROP POLICY IF EXISTS returns_update_shop_or_admin ON public.returns_replacements;
CREATE POLICY returns_update_shop_or_admin ON public.returns_replacements
  FOR UPDATE USING (
    EXISTS (
      SELECT 1 FROM public.orders o
      WHERE o.id = returns_replacements.order_id AND o.shop_id = public.current_shop_id()
    )
    OR public.is_admin()
  );

DROP POLICY IF EXISTS offers_read_active ON public.offers_discounts;
CREATE POLICY offers_read_active ON public.offers_discounts
  FOR SELECT USING (is_active = TRUE OR shop_id = public.current_shop_id() OR public.is_admin());

DROP POLICY IF EXISTS offers_manage_shop_or_admin ON public.offers_discounts;
CREATE POLICY offers_manage_shop_or_admin ON public.offers_discounts
  FOR ALL USING (shop_id = public.current_shop_id() OR public.is_admin())
  WITH CHECK (shop_id = public.current_shop_id() OR public.is_admin());

DROP POLICY IF EXISTS margins_read_authenticated ON public.margin_configs;
CREATE POLICY margins_read_authenticated ON public.margin_configs
  FOR SELECT USING (auth.uid() IS NOT NULL);

DROP POLICY IF EXISTS margins_admin_write ON public.margin_configs;
CREATE POLICY margins_admin_write ON public.margin_configs
  FOR ALL USING (public.is_admin())
  WITH CHECK (public.is_admin());
