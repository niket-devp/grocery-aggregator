-- ============================================================================
-- 014_reserve_on_place_and_reject_restock.sql
-- FreshCart: Reserve stock immediately when order is placed, keep stock intact
-- during accept/prepare/pack, validate full reservation release on pickup,
-- and restore available_stock + release reserved_stock on cancel or reject
-- before pickup (Physical Stock = Available Stock + Reserved Stock).
-- ============================================================================

-- 1. Reserve stock atomically when customer places an order (checkout)
CREATE OR REPLACE FUNCTION public.reserve_order_stock(p_order_id UUID)
RETURNS public.orders
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_order public.orders%ROWTYPE;
  v_item RECORD;
  v_rows INTEGER;
  v_expected_count INTEGER := 0;
  v_reserved_count INTEGER := 0;
BEGIN
  SELECT * INTO v_order
  FROM public.orders
  WHERE id = p_order_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Order % not found', p_order_id;
  END IF;

  IF v_order.status IN ('cancelled', 'rejected', 'delivered', 'out_for_delivery', 'picked_up') THEN
    RAISE EXCEPTION 'Cannot reserve stock for order % in status %', p_order_id, v_order.status;
  END IF;

  FOR v_item IN
    SELECT oi.id, oi.shop_product_id, oi.product_name_snapshot, oi.quantity
    FROM public.order_items oi
    WHERE oi.order_id = p_order_id
      AND oi.stock_deducted = FALSE
      AND oi.shop_product_id IS NOT NULL
    ORDER BY oi.shop_product_id
  LOOP
    v_expected_count := v_expected_count + 1;

    UPDATE public.shop_products
    SET stock = stock - v_item.quantity,
        reserved_stock = reserved_stock + v_item.quantity,
        updated_at = NOW()
    WHERE shop_products_id = v_item.shop_product_id
      AND stock >= v_item.quantity;

    GET DIAGNOSTICS v_rows = ROW_COUNT;

    IF v_rows <> 1 THEN
      RAISE EXCEPTION 'Insufficient stock for % (required: %)',
        v_item.product_name_snapshot, v_item.quantity;
    END IF;

    UPDATE public.order_items
    SET stock_deducted = TRUE
    WHERE id = v_item.id;

    v_reserved_count := v_reserved_count + 1;
  END LOOP;

  IF v_reserved_count <> v_expected_count THEN
    RAISE EXCEPTION 'Failed to reserve all items for order %', p_order_id;
  END IF;

  UPDATE public.shop_orders
  SET stock_deducted = TRUE,
      reserved_released = FALSE,
      updated_at = NOW()
  WHERE order_id = p_order_id;

  RETURN v_order;
END;
$$;

-- 2. Shopkeeper acceptance transitions status only (stock already reserved on place;
-- safely reserves legacy unreserved placed orders without double-deducting)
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

  IF v_shop_order.status <> 'placed' THEN
    RAISE EXCEPTION 'Shop order % is already processed (status: %)',
      v_shop_order.id, v_shop_order.status;
  END IF;

  IF v_shop_order.stock_deducted = FALSE THEN
    FOR v_item IN
      SELECT oi.id, oi.shop_product_id, oi.product_name_snapshot, oi.quantity
      FROM public.order_items oi
      WHERE (oi.shop_order_id = p_shop_order_id OR oi.order_id = v_shop_order.order_id)
        AND oi.stock_deducted = FALSE
        AND oi.shop_product_id IS NOT NULL
      ORDER BY oi.shop_product_id
    LOOP
      UPDATE public.shop_products
      SET stock = stock - v_item.quantity,
          reserved_stock = reserved_stock + v_item.quantity,
          updated_at = NOW()
      WHERE shop_products_id = v_item.shop_product_id
        AND stock >= v_item.quantity;

      GET DIAGNOSTICS v_rows = ROW_COUNT;

      IF v_rows <> 1 THEN
        RAISE EXCEPTION 'Insufficient stock for % (required: %)',
          v_item.product_name_snapshot, v_item.quantity;
      END IF;

      UPDATE public.order_items
      SET stock_deducted = TRUE
      WHERE id = v_item.id;
    END LOOP;
  END IF;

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

-- 3. Release reserved_stock ONLY after validating every item reservation update succeeds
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
  v_rows INTEGER;
  v_expected_count INTEGER := 0;
  v_released_count INTEGER := 0;
  v_mark_released BOOLEAN := FALSE;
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

  v_mark_released := COALESCE(v_shop_order.reserved_released, FALSE);

  IF v_shop_order.stock_deducted = TRUE AND v_mark_released = FALSE THEN
    SELECT COUNT(*) INTO v_expected_count
    FROM public.order_items oi
    WHERE (oi.shop_order_id = p_shop_order_id OR oi.order_id = v_shop_order.order_id)
      AND oi.stock_deducted = TRUE
      AND oi.shop_product_id IS NOT NULL;

    IF v_expected_count = 0 THEN
      RAISE EXCEPTION 'Cannot mark reserved_released for shop order %: no deducted items found', p_shop_order_id;
    END IF;

    FOR v_item IN
      SELECT oi.id, oi.shop_product_id, oi.product_name_snapshot, oi.quantity
      FROM public.order_items oi
      WHERE (oi.shop_order_id = p_shop_order_id OR oi.order_id = v_shop_order.order_id)
        AND oi.stock_deducted = TRUE
        AND oi.shop_product_id IS NOT NULL
      ORDER BY oi.shop_product_id
    LOOP
      UPDATE public.shop_products
      SET reserved_stock = reserved_stock - v_item.quantity,
          updated_at = NOW()
      WHERE shop_products_id = v_item.shop_product_id
        AND reserved_stock >= v_item.quantity;

      GET DIAGNOSTICS v_rows = ROW_COUNT;

      IF v_rows <> 1 THEN
        RAISE EXCEPTION 'Cannot release reserved stock for % (required: %): insufficient reserved_stock',
          v_item.product_name_snapshot, v_item.quantity;
      END IF;

      v_released_count := v_released_count + 1;
    END LOOP;

    IF v_released_count <> v_expected_count THEN
      RAISE EXCEPTION 'Incomplete reservation release (% of %) for shop order %',
        v_released_count, v_expected_count, p_shop_order_id;
    END IF;

    v_mark_released := TRUE;
  END IF;

  UPDATE public.shop_orders
  SET status = p_next_status,
      reserved_released = v_mark_released,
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

-- 4. Customer cancels before pickup -> increase available stock & decrease reserved_stock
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
  v_rows INTEGER;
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

  IF v_order.status NOT IN ('placed', 'accepted', 'preparing', 'ready_for_pickup', 'packed') THEN
    RAISE EXCEPTION 'Order can only be cancelled before pickup.';
  END IF;

  FOR v_item IN
    SELECT oi.id, oi.shop_product_id, oi.product_name_snapshot, oi.quantity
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
        reserved_stock = reserved_stock - v_item.quantity,
        updated_at = NOW()
    WHERE shop_products_id = v_item.shop_product_id
      AND reserved_stock >= v_item.quantity;

    GET DIAGNOSTICS v_rows = ROW_COUNT;

    IF v_rows <> 1 THEN
      RAISE EXCEPTION 'Cannot restore reserved stock on cancel for % (required: %)',
        v_item.product_name_snapshot, v_item.quantity;
    END IF;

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

-- 5. Shopkeeper rejects order before pickup -> increase available stock & decrease reserved_stock
CREATE OR REPLACE FUNCTION public.reject_shop_order(
  p_shop_order_id UUID,
  p_reason TEXT DEFAULT 'Rejected by shopkeeper'
)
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

  IF v_shop_order.status NOT IN ('placed', 'accepted', 'preparing', 'ready_for_pickup', 'packed')
     OR COALESCE(v_shop_order.reserved_released, FALSE) = TRUE THEN
    RAISE EXCEPTION 'Only pre-pickup orders can be rejected (current status: %)', v_shop_order.status;
  END IF;

  IF v_shop_order.stock_deducted = TRUE AND COALESCE(v_shop_order.reserved_released, FALSE) = FALSE THEN
    FOR v_item IN
      SELECT oi.id, oi.shop_product_id, oi.product_name_snapshot, oi.quantity
      FROM public.order_items oi
      WHERE (oi.shop_order_id = p_shop_order_id OR oi.order_id = v_shop_order.order_id)
        AND oi.stock_deducted = TRUE
        AND oi.shop_product_id IS NOT NULL
      ORDER BY oi.shop_product_id
    LOOP
      UPDATE public.shop_products
      SET stock = stock + v_item.quantity,
          reserved_stock = reserved_stock - v_item.quantity,
          updated_at = NOW()
      WHERE shop_products_id = v_item.shop_product_id
        AND reserved_stock >= v_item.quantity;

      GET DIAGNOSTICS v_rows = ROW_COUNT;

      IF v_rows <> 1 THEN
        RAISE EXCEPTION 'Cannot restore reserved stock on reject for % (required: %)',
          v_item.product_name_snapshot, v_item.quantity;
      END IF;

      UPDATE public.order_items
      SET stock_deducted = FALSE
      WHERE id = v_item.id;
    END LOOP;
  END IF;

  UPDATE public.shop_orders
  SET status = 'rejected',
      stock_deducted = FALSE,
      reserved_released = FALSE,
      updated_at = NOW()
  WHERE id = p_shop_order_id
  RETURNING * INTO v_shop_order;

  UPDATE public.delivery_assignments
  SET assignment_status = 'cancelled',
      updated_at = NOW()
  WHERE (shop_order_id = p_shop_order_id OR order_id = v_shop_order.order_id)
    AND assignment_status IN ('pending_acceptance', 'assigned');

  UPDATE public.orders
  SET status = 'rejected',
      rejection_reason = COALESCE(NULLIF(TRIM(p_reason), ''), 'Rejected by shopkeeper'),
      updated_at = NOW()
  WHERE id = v_shop_order.order_id
    AND status NOT IN ('picked_up', 'out_for_delivery', 'delivered', 'cancelled');

  RETURN v_shop_order;
END;
$$;

GRANT EXECUTE ON FUNCTION public.reserve_order_stock(UUID)
  TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.accept_shop_order(UUID)
  TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.release_reserved_stock_on_pickup(UUID, VARCHAR)
  TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.cancel_customer_order(UUID, UUID, TEXT)
  TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.reject_shop_order(UUID, TEXT)
  TO authenticated, service_role;
