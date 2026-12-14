-- ============================================================================
-- 006_create_order_tables.sql
-- FreshCart: Checkout Batches, Shop-Split Orders, Order Items,
-- Status History Audit Trigger, and Atomic Order Acceptance Function
-- ============================================================================

-- 9A. Checkout Batches (Groups shop-split orders placed in a single checkout)
CREATE TABLE IF NOT EXISTS public.checkout_batches (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  customer_id UUID NOT NULL REFERENCES public.users(id) ON DELETE RESTRICT,
  address_snapshot JSONB NOT NULL,
  pincode CHAR(6) NOT NULL CHECK (pincode ~ '^\d{6}$'),
  grand_total NUMERIC(10, 2) NOT NULL CHECK (grand_total >= 0),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_checkout_batches_customer
  ON public.checkout_batches (customer_id, created_at DESC);

-- 9B. Orders (One order record per shop to preserve shop-wise breakdown)
CREATE TABLE IF NOT EXISTS public.orders (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_code VARCHAR(24) NOT NULL UNIQUE,
  checkout_batch_id UUID REFERENCES public.checkout_batches(id) ON DELETE SET NULL,
  customer_id UUID NOT NULL REFERENCES public.users(id) ON DELETE RESTRICT,
  shop_id UUID NOT NULL REFERENCES public.shops(id) ON DELETE RESTRICT,
  status public.order_status NOT NULL DEFAULT 'placed',
  stock_deducted BOOLEAN NOT NULL DEFAULT FALSE,
  rejection_reason TEXT NOT NULL DEFAULT '',
  delivery_instructions TEXT NOT NULL DEFAULT '',
  subtotal NUMERIC(10, 2) NOT NULL CHECK (subtotal >= 0),
  discount_total NUMERIC(10, 2) NOT NULL DEFAULT 0 CHECK (discount_total >= 0),
  delivery_fee NUMERIC(10, 2) NOT NULL DEFAULT 0 CHECK (delivery_fee >= 0),
  total_amount NUMERIC(10, 2) NOT NULL CHECK (total_amount >= 0),
  platform_margin_amount NUMERIC(10, 2) NOT NULL DEFAULT 0 CHECK (platform_margin_amount >= 0),
  shopkeeper_payout_amount NUMERIC(10, 2) NOT NULL DEFAULT 0 CHECK (shopkeeper_payout_amount >= 0),
  delivery_payout_amount NUMERIC(10, 2) NOT NULL DEFAULT 0 CHECK (delivery_payout_amount >= 0),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_orders_customer_created
  ON public.orders (customer_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_orders_shop_status_created
  ON public.orders (shop_id, status, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_orders_batch ON public.orders (checkout_batch_id);
CREATE INDEX IF NOT EXISTS idx_orders_status ON public.orders (status);

DROP TRIGGER IF EXISTS trg_orders_updated_at ON public.orders;
CREATE TRIGGER trg_orders_updated_at
  BEFORE UPDATE ON public.orders
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

-- 10. Order Items
CREATE TABLE IF NOT EXISTS public.order_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id UUID NOT NULL REFERENCES public.orders(id) ON DELETE CASCADE,
  shop_product_id UUID NOT NULL REFERENCES public.shop_products(id) ON DELETE RESTRICT,
  master_product_id UUID NOT NULL REFERENCES public.master_products(id) ON DELETE RESTRICT,
  product_name_snapshot VARCHAR(160) NOT NULL,
  unit_snapshot VARCHAR(40) NOT NULL,
  quantity INTEGER NOT NULL CHECK (quantity > 0),
  unit_price NUMERIC(10, 2) NOT NULL CHECK (unit_price >= 0),
  mrp_snapshot NUMERIC(10, 2) NOT NULL CHECK (mrp_snapshot >= 0),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_order_items_order ON public.order_items (order_id);
CREATE INDEX IF NOT EXISTS idx_order_items_master_product ON public.order_items (master_product_id);

-- 14. Order Tracking and Status History
CREATE TABLE IF NOT EXISTS public.order_status_history (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id UUID NOT NULL REFERENCES public.orders(id) ON DELETE CASCADE,
  status public.order_status NOT NULL,
  changed_by_user_id UUID REFERENCES public.users(id) ON DELETE SET NULL,
  note TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_order_status_history_order
  ON public.order_status_history (order_id, created_at ASC);

-- Automatically append timeline entries whenever an order is created or changes status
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
        ELSE COALESCE(NULLIF(NEW.rejection_reason, ''), 'Status updated to ' || NEW.status::TEXT)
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

-- Atomic shopkeeper order acceptance preventing double deduction or negative inventory
CREATE OR REPLACE FUNCTION public.accept_shop_order(p_order_id UUID)
RETURNS public.orders
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_order public.orders%ROWTYPE;
  v_item RECORD;
  v_updated_rows INTEGER;
BEGIN
  SELECT * INTO v_order
  FROM public.orders
  WHERE id = p_order_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Order % not found', p_order_id;
  END IF;

  IF v_order.status <> 'placed' OR v_order.stock_deducted = TRUE THEN
    RAISE EXCEPTION 'Order % has already been processed (status: %)', v_order.order_code, v_order.status;
  END IF;

  FOR v_item IN
    SELECT oi.shop_product_id, oi.product_name_snapshot, oi.quantity
    FROM public.order_items oi
    WHERE oi.order_id = p_order_id
    ORDER BY oi.shop_product_id
  LOOP
    UPDATE public.shop_products
    SET stock = stock - v_item.quantity,
        reserved_stock = reserved_stock + v_item.quantity,
        updated_at = NOW()
    WHERE id = v_item.shop_product_id
      AND stock >= v_item.quantity;

    GET DIAGNOSTICS v_updated_rows = ROW_COUNT;

    IF v_updated_rows = 0 THEN
      RAISE EXCEPTION 'Insufficient stock for % (requested qty: %)',
        v_item.product_name_snapshot, v_item.quantity;
    END IF;
  END LOOP;

  UPDATE public.orders
  SET status = 'accepted',
      stock_deducted = TRUE,
      updated_at = NOW()
  WHERE id = p_order_id
  RETURNING * INTO v_order;

  RETURN v_order;
END;
$$;
