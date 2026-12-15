-- ============================================================================
-- 008_create_delivery_tables.sql
-- FreshCart (Section 5 Schema): Delivery Partners & Delivery Assignments
-- ============================================================================

-- 18. delivery_partners
CREATE TABLE IF NOT EXISTS public.delivery_partners (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL UNIQUE REFERENCES public.users(user_id) ON DELETE CASCADE,
  name VARCHAR(150),
  phone VARCHAR(15) CHECK (phone IS NULL OR phone ~ '^\d{10,15}$'),
  city VARCHAR(100),
  pincode VARCHAR(10) CHECK (pincode IS NULL OR pincode ~ '^\d{6,10}$'),
  vehicle_type VARCHAR(50),
  vehicle_number VARCHAR(20) UNIQUE,
  license_number VARCHAR(50),
  bank_account_last4 CHAR(4) CHECK (bank_account_last4 IS NULL OR bank_account_last4 ~ '^\d{4}$'),
  bank_ifsc VARCHAR(11),
  status VARCHAR(20) NOT NULL DEFAULT 'pending'
    CHECK (status IN ('pending', 'active', 'inactive')),
  availability VARCHAR(20) NOT NULL DEFAULT 'offline'
    CHECK (availability IN ('available', 'offline')),
  rating NUMERIC(2, 1) NOT NULL DEFAULT 5.0 CHECK (rating BETWEEN 1.0 AND 5.0),
  approved_by UUID REFERENCES public.users(user_id) ON DELETE SET NULL,
  approved_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_delivery_partners_zone
  ON public.delivery_partners (pincode, status, availability);

DROP TRIGGER IF EXISTS trg_delivery_partners_updated_at ON public.delivery_partners;
CREATE TRIGGER trg_delivery_partners_updated_at
  BEFORE UPDATE ON public.delivery_partners
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

-- 19. delivery_assignments
CREATE TABLE IF NOT EXISTS public.delivery_assignments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id UUID NOT NULL REFERENCES public.orders(id) ON DELETE CASCADE,
  shop_order_id UUID REFERENCES public.shop_orders(id) ON DELETE CASCADE,
  delivery_partner_id UUID NOT NULL REFERENCES public.delivery_partners(id) ON DELETE RESTRICT,
  assignment_status VARCHAR(30) NOT NULL DEFAULT 'assigned'
    CHECK (assignment_status IN (
      'pending_acceptance',
      'assigned',
      'picked_up',
      'out_for_delivery',
      'completed',
      'rejected',
      'cancelled'
    )),
  base_fee NUMERIC(10, 2) NOT NULL DEFAULT 0 CHECK (base_fee >= 0),
  tip_amount NUMERIC(10, 2) NOT NULL DEFAULT 0 CHECK (tip_amount >= 0),
  total_payout NUMERIC(10, 2) NOT NULL DEFAULT 0 CHECK (total_payout >= 0),
  cashondelivery_collected NUMERIC(10, 2) NOT NULL DEFAULT 0 CHECK (cashondelivery_collected >= 0),
  pickup_verified BOOLEAN NOT NULL DEFAULT FALSE,
  pickup_notes TEXT,
  delivery_proof_note TEXT,
  picked_up_at TIMESTAMPTZ,
  delivered_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (order_id, delivery_partner_id)
);

CREATE INDEX IF NOT EXISTS idx_delivery_assignments_partner_status
  ON public.delivery_assignments (delivery_partner_id, assignment_status);
CREATE INDEX IF NOT EXISTS idx_delivery_assignments_order
  ON public.delivery_assignments (order_id);

DROP TRIGGER IF EXISTS trg_delivery_assignments_updated_at ON public.delivery_assignments;
CREATE TRIGGER trg_delivery_assignments_updated_at
  BEFORE UPDATE ON public.delivery_assignments
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();
