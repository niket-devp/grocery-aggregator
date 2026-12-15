-- ============================================================================
-- 006_create_order_tables.sql
-- FreshCart (Section 5 Schema): Orders, Shop Orders, Order Items,
-- Order Status History (8-step + return/replace), and Safe Stock Deduction
-- ============================================================================

-- 15. orders (Customer order record with invoice, tax, and margin metadata)
CREATE TABLE IF NOT EXISTS public.orders (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_code VARCHAR(50) NOT NULL UNIQUE,
  invoice_number VARCHAR(50) UNIQUE,
  customer_id UUID NOT NULL REFERENCES public.users(user_id) ON DELETE RESTRICT,
  shop_id UUID NOT NULL REFERENCES public.shops(shop_id) ON DELETE RESTRICT,
  address_snapshot JSONB NOT NULL DEFAULT '{}'::jsonb,
  pincode VARCHAR(10),
  expected_delivery_at TIMESTAMPTZ,
  status VARCHAR(30) NOT NULL DEFAULT 'placed'
    CHECK (status IN (
      'placed',
      'accepted',
      'preparing',
      'ready_for_pickup',
      'assigned',
      'packed',
      'picked_up',
      'out_for_delivery',
      'delivered',
      'cancelled',
      'rejected',
      'return_requested',
      'return_approved',
      'returned',
      'replace_requested',
      'replace_approved',
      'replaced'
    )),
  rejection_reason TEXT,
  delivery_instructions TEXT,
  subtotal NUMERIC(10, 2) NOT NULL DEFAULT 0 CHECK (subtotal >= 0),
  discount_total NUMERIC(10, 2) NOT NULL DEFAULT 0 CHECK (discount_total >= 0),
  tax_amount NUMERIC(10, 2) NOT NULL DEFAULT 0 CHECK (tax_amount >= 0),
  delivery_fee NUMERIC(10, 2) NOT NULL DEFAULT 0 CHECK (delivery_fee >= 0),
  total_amount NUMERIC(10, 2) NOT NULL DEFAULT 0 CHECK (total_amount >= 0),
  platform_margin_amount NUMERIC(10, 2) NOT NULL DEFAULT 0 CHECK (platform_margin_amount >= 0),
  shopkeeper_payout_amount NUMERIC(10, 2) NOT NULL DEFAULT 0 CHECK (shopkeeper_payout_amount >= 0),
  delivery_payout_amount NUMERIC(10, 2) NOT NULL DEFAULT 0 CHECK (delivery_payout_amount >= 0),
  settlement_status VARCHAR(20) NOT NULL DEFAULT 'pending'
    CHECK (settlement_status IN ('pending', 'paid')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_orders_customer_created ON public.orders (customer_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_orders_shop_status ON public.orders (shop_id, status, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_orders_status ON public.orders (status);

DROP TRIGGER IF EXISTS trg_orders_updated_at ON public.orders;
CREATE TRIGGER trg_orders_updated_at
  BEFORE UPDATE ON public.orders
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

-- 10. shop_orders (Per-shop breakdown linked to parent order)
CREATE TABLE IF NOT EXISTS public.shop_orders (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id UUID NOT NULL REFERENCES public.orders(id) ON DELETE CASCADE,
  shop_id UUID NOT NULL REFERENCES public.shops(shop_id) ON DELETE RESTRICT,
  status VARCHAR(30) NOT NULL DEFAULT 'placed'
    CHECK (status IN (
      'placed',
      'accepted',
      'preparing',
      'ready_for_pickup',
      'assigned',
      'packed',
      'picked_up',
      'out_for_delivery',
      'delivered',
      'cancelled',
      'rejected',
      'return_requested',
      'return_approved',
      'returned',
      'replace_requested',
      'replace_approved',
      'replaced'
    )),
  stock_deducted BOOLEAN NOT NULL DEFAULT FALSE,
  subtotal NUMERIC(10, 2) NOT NULL DEFAULT 0 CHECK (subtotal >= 0),
  discount_total NUMERIC(10, 2) NOT NULL DEFAULT 0 CHECK (discount_total >= 0),
  tax_amount NUMERIC(10, 2) NOT NULL DEFAULT 0 CHECK (tax_amount >= 0),
  total_amount NUMERIC(10, 2) NOT NULL DEFAULT 0 CHECK (total_amount >= 0),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (order_id, shop_id)
);

CREATE INDEX IF NOT EXISTS idx_shop_orders_shop_status ON public.shop_orders (shop_id, status, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_shop_orders_order ON public.shop_orders (order_id);

DROP TRIGGER IF EXISTS trg_shop_orders_updated_at ON public.shop_orders;
CREATE TRIGGER trg_shop_orders_updated_at
  BEFORE UPDATE ON public.shop_orders
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

-- 16. order_items
CREATE TABLE IF NOT EXISTS public.order_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id UUID NOT NULL REFERENCES public.orders(id) ON DELETE CASCADE,
  shop_order_id UUID REFERENCES public.shop_orders(id) ON DELETE CASCADE,
  shop_product_id UUID REFERENCES public.shop_products(shop_products_id) ON DELETE SET NULL,
  master_product_id UUID REFERENCES public.master_products(master_products_id) ON DELETE RESTRICT,
  product_name_snapshot VARCHAR(160) NOT NULL,
  unit_snapshot VARCHAR(40) NOT NULL,
  quantity INTEGER NOT NULL CHECK (quantity > 0),
  unit_price NUMERIC(10, 2) NOT NULL CHECK (unit_price >= 0),
  mrp_snapshot NUMERIC(10, 2) NOT NULL CHECK (mrp_snapshot >= 0),
  stock_deducted BOOLEAN NOT NULL DEFAULT FALSE
);

CREATE INDEX IF NOT EXISTS idx_order_items_order ON public.order_items (order_id);
CREATE INDEX IF NOT EXISTS idx_order_items_shop_order ON public.order_items (shop_order_id);
CREATE INDEX IF NOT EXISTS idx_order_items_master_product ON public.order_items (master_product_id);

-- 20. order_status_history
CREATE TABLE IF NOT EXISTS public.order_status_history (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id UUID NOT NULL REFERENCES public.orders(id) ON DELETE CASCADE,
  shop_order_id UUID REFERENCES public.shop_orders(id) ON DELETE CASCADE,
  status VARCHAR(30) NOT NULL,
  changed_by_user_id UUID REFERENCES public.users(user_id) ON DELETE SET NULL,
  note TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_order_status_history_order
  ON public.order_status_history (order_id, created_at ASC);

CREATE OR REPLACE FUNCTION public.log_order_status_change()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF TG_OP = 'INSERT' OR OLD.status IS DISTINCT FROM NEW.status THEN
    INSERT INTO public.order_status_history (order_id, status, changed_by_user_id, note)
    VALUES (
      NEW.id,
      NEW.status,
      auth.uid(),
      CASE
        WHEN TG_OP = 'INSERT' THEN 'Order placed'
        ELSE COALESCE(NULLIF(NEW.rejection_reason, ''), 'Status updated to ' || NEW.status)
      END
    );
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_log_order_status_change ON public.orders;
CREATE TRIGGER trg_log_order_status_change
  AFTER INSERT OR UPDATE OF status ON public.orders
  FOR EACH ROW
  EXECUTE FUNCTION public.log_order_status_change();

-- Atomic shopkeeper order acceptance preventing double deduction or negative stock
CREATE OR REPLACE FUNCTION public.accept_shop_order(p_shop_order_id UUID)
RETURNS public.shop_orders
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_shop_order public.shop_orders%ROWTYPE;
  v_item RECORD;
  v_rows INTEGER;
BEGIN
  SELECT * INTO v_shop_order
  FROM public.shop_orders
  WHERE id = p_shop_order_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Shop order % not found', p_shop_order_id;
  END IF;

  IF v_shop_order.status <> 'placed' OR v_shop_order.stock_deducted = TRUE THEN
    RAISE EXCEPTION 'Shop order % is already processed (status: %)',
      v_shop_order.id, v_shop_order.status;
  END IF;

  FOR v_item IN
    SELECT oi.id, oi.shop_product_id, oi.product_name_snapshot, oi.quantity
    FROM public.order_items oi
    WHERE (oi.shop_order_id = p_shop_order_id OR oi.order_id = v_shop_order.order_id)
      AND oi.stock_deducted = FALSE
    ORDER BY oi.shop_product_id
  LOOP
    UPDATE public.shop_products
    SET stock = stock - v_item.quantity,
        reserved_stock = reserved_stock + v_item.quantity,
        updated_at = NOW()
    WHERE shop_products_id = v_item.shop_product_id
      AND stock >= v_item.quantity;

    GET DIAGNOSTICS v_rows = ROW_COUNT;

    IF v_rows = 0 THEN
      RAISE EXCEPTION 'Insufficient stock for % (required: %)',
        v_item.product_name_snapshot, v_item.quantity;
    END IF;

    UPDATE public.order_items
    SET stock_deducted = TRUE
    WHERE id = v_item.id;
  END LOOP;

  UPDATE public.shop_orders
  SET status = 'accepted',
      stock_deducted = TRUE,
      updated_at = NOW()
  WHERE id = p_shop_order_id
  RETURNING * INTO v_shop_order;

  UPDATE public.orders
  SET status = 'accepted',
      updated_at = NOW()
  WHERE id = v_shop_order.order_id
    AND status = 'placed';

  RETURN v_shop_order;
END;
$$;
