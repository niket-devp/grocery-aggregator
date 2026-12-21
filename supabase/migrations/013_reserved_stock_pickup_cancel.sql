-- ============================================================================
-- 013_reserved_stock_pickup_cancel.sql
-- FreshCart: Release reserved_stock when picked up & restore reserved_stock to
-- permanent stock when customer cancels an accepted order.
-- ============================================================================

ALTER TABLE public.shop_orders
  ADD COLUMN IF NOT EXISTS reserved_released BOOLEAN NOT NULL DEFAULT FALSE;

-- Release reserved_stock atomically when order is handed over / picked up
CREATE OR REPLACE FUNCTION public.release_reserved_stock_on_pickup(
  p_shop_order_id UUID,
  p_next_status VARCHAR DEFAULT 'picked_up'
)
RETURNS public.shop_orders
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_shop_order public.shop_orders%ROWTYPE;
  v_item RECORD;
BEGIN
  IF p_next_status NOT IN ('picked_up', 'out_for_delivery') THEN
    RAISE EXCEPTION 'Invalid pickup transition status: %', p_next_status;
  END IF;

  SELECT * INTO v_shop_order
  FROM public.shop_orders
  WHERE id = p_shop_order_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Shop order % not found', p_shop_order_id;
  END IF;

  IF v_shop_order.status IN ('cancelled', 'rejected') THEN
    RAISE EXCEPTION 'Cannot mark % order as %', v_shop_order.status, p_next_status;
  END IF;

  IF v_shop_order.stock_deducted = TRUE AND v_shop_order.reserved_released = FALSE THEN
    FOR v_item IN
      SELECT oi.id, oi.shop_product_id, oi.quantity
      FROM public.order_items oi
      WHERE (oi.shop_order_id = p_shop_order_id OR oi.order_id = v_shop_order.order_id)
        AND oi.stock_deducted = TRUE
        AND oi.shop_product_id IS NOT NULL
      ORDER BY oi.shop_product_id
    LOOP
      UPDATE public.shop_products
      SET reserved_stock = GREATEST(0, reserved_stock - v_item.quantity),
          updated_at = NOW()
      WHERE shop_products_id = v_item.shop_product_id;
    END LOOP;
  END IF;

  UPDATE public.shop_orders
  SET status = p_next_status,
      reserved_released = CASE WHEN stock_deducted THEN TRUE ELSE reserved_released END,
      updated_at = NOW()
  WHERE id = p_shop_order_id
  RETURNING * INTO v_shop_order;

  UPDATE public.orders
  SET status = p_next_status,
      updated_at = NOW()
  WHERE id = v_shop_order.order_id
    AND status NOT IN ('delivered', 'cancelled', 'rejected', 'returned', 'replaced');

  RETURN v_shop_order;
END;
$$;

-- Cancel order and return any reserved_stock back to permanent stock
CREATE OR REPLACE FUNCTION public.cancel_customer_order(
  p_order_id UUID,
  p_customer_id UUID,
  p_reason TEXT DEFAULT 'Cancelled by customer'
)
RETURNS public.orders
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_order public.orders%ROWTYPE;
  v_item RECORD;
BEGIN
  SELECT * INTO v_order
  FROM public.orders
  WHERE id = p_order_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Order % not found', p_order_id;
  END IF;

  IF v_order.customer_id <> p_customer_id THEN
    RAISE EXCEPTION 'Order does not belong to current customer';
  END IF;

  IF v_order.status NOT IN ('placed', 'accepted') THEN
    RAISE EXCEPTION 'Order can only be cancelled before packing/dispatch.';
  END IF;

  FOR v_item IN
    SELECT oi.id, oi.shop_product_id, oi.quantity
    FROM public.order_items oi
    LEFT JOIN public.shop_orders so ON so.id = oi.shop_order_id
    WHERE oi.order_id = p_order_id
      AND oi.stock_deducted = TRUE
      AND COALESCE(so.reserved_released, FALSE) = FALSE
      AND oi.shop_product_id IS NOT NULL
    ORDER BY oi.shop_product_id
  LOOP
    UPDATE public.shop_products
    SET stock = stock + v_item.quantity,
        reserved_stock = GREATEST(0, reserved_stock - v_item.quantity),
        updated_at = NOW()
    WHERE shop_products_id = v_item.shop_product_id;

    UPDATE public.order_items
    SET stock_deducted = FALSE
    WHERE id = v_item.id;
  END LOOP;

  UPDATE public.shop_orders
  SET status = 'cancelled',
      stock_deducted = FALSE,
      reserved_released = FALSE,
      updated_at = NOW()
  WHERE order_id = p_order_id;

  UPDATE public.delivery_assignments
  SET assignment_status = 'cancelled',
      updated_at = NOW()
  WHERE order_id = p_order_id
    AND assignment_status IN ('pending_acceptance', 'assigned');

  UPDATE public.orders
  SET status = 'cancelled',
      rejection_reason = COALESCE(NULLIF(TRIM(p_reason), ''), 'Cancelled by customer'),
      updated_at = NOW()
  WHERE id = p_order_id
  RETURNING * INTO v_order;

  RETURN v_order;
END;
$$;

GRANT EXECUTE ON FUNCTION public.release_reserved_stock_on_pickup(UUID, VARCHAR)
  TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.cancel_customer_order(UUID, UUID, TEXT)
  TO authenticated, service_role;
