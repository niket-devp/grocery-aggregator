-- ============================================================================
-- 009_create_rating_notification_tables.sql
-- FreshCart: Verified-Purchase Ratings, Out-of-Stock Notify Subscriptions,
-- and Unified Multi-Role Notifications
-- ============================================================================

-- 15. Product Ratings and Reviews
CREATE TABLE IF NOT EXISTS public.product_ratings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  customer_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  order_id UUID NOT NULL REFERENCES public.orders(id) ON DELETE CASCADE,
  master_product_id UUID NOT NULL REFERENCES public.master_products(id) ON DELETE CASCADE,
  rating SMALLINT NOT NULL CHECK (rating BETWEEN 1 AND 5),
  comment TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (customer_id, master_product_id)
);

CREATE INDEX IF NOT EXISTS idx_product_ratings_product
  ON public.product_ratings (master_product_id, created_at DESC);

DROP TRIGGER IF EXISTS trg_product_ratings_updated_at ON public.product_ratings;
CREATE TRIGGER trg_product_ratings_updated_at
  BEFORE UPDATE ON public.product_ratings
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

-- Enforce that only customers with a delivered (or return/replace) order containing
-- master_product_id can submit or update a rating for that product.
CREATE OR REPLACE FUNCTION public.validate_verified_purchase_rating()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
DECLARE
  v_eligible BOOLEAN;
BEGIN
  SELECT EXISTS (
    SELECT 1
    FROM public.orders o
    JOIN public.order_items oi ON oi.order_id = o.id
    WHERE o.id = NEW.order_id
      AND o.customer_id = NEW.customer_id
      AND oi.master_product_id = NEW.master_product_id
      AND o.status IN (
        'delivered',
        'return_requested',
        'return_approved',
        'returned',
        'replace_requested',
        'replace_approved',
        'replaced'
      )
  )
  INTO v_eligible;

  IF NOT v_eligible THEN
    RAISE EXCEPTION 'Verified delivered purchase is required before rating this product.';
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_validate_verified_purchase_rating ON public.product_ratings;
CREATE TRIGGER trg_validate_verified_purchase_rating
  BEFORE INSERT OR UPDATE OF order_id, master_product_id, customer_id ON public.product_ratings
  FOR EACH ROW
  EXECUTE FUNCTION public.validate_verified_purchase_rating();

-- 16A. Customer Out-of-Stock Restock Subscriptions ("Notify Me")
CREATE TABLE IF NOT EXISTS public.stock_notify_requests (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  customer_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  shop_product_id UUID NOT NULL REFERENCES public.shop_products(id) ON DELETE CASCADE,
  pincode CHAR(6) NOT NULL CHECK (pincode ~ '^\d{6}$'),
  is_notified BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (customer_id, shop_product_id)
);

CREATE INDEX IF NOT EXISTS idx_stock_notify_requests_pending
  ON public.stock_notify_requests (shop_product_id, is_notified);

-- 16B. Notifications (Admin alerts, credentials, out-of-stock & order updates)
CREATE TABLE IF NOT EXISTS public.notifications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  recipient_user_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  recipient_role public.user_role NOT NULL,
  type VARCHAR(40) NOT NULL,
  title VARCHAR(160) NOT NULL,
  message TEXT NOT NULL,
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  is_read BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_notifications_recipient_unread
  ON public.notifications (recipient_user_id, is_read, created_at DESC);
