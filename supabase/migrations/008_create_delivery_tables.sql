-- ============================================================================
-- 008_create_delivery_tables.sql
-- FreshCart: Delivery Partners & Order Delivery Assignments / Earnings
-- ============================================================================

-- 12. Delivery Partners
CREATE TABLE IF NOT EXISTS public.delivery_partners (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL UNIQUE REFERENCES public.users(id) ON DELETE CASCADE,
  name VARCHAR(120) NOT NULL,
  generated_username VARCHAR(60) UNIQUE,
  email VARCHAR(160) NOT NULL UNIQUE,
  phone CHAR(10) NOT NULL CHECK (phone ~ '^\d{10}$'),
  address TEXT NOT NULL,
  city VARCHAR(80) NOT NULL,
  pincode CHAR(6) NOT NULL CHECK (pincode ~ '^\d{6}$'),
  vehicle_type VARCHAR(50) NOT NULL,
  vehicle_number VARCHAR(30) NOT NULL UNIQUE,
  license_number VARCHAR(40) NOT NULL UNIQUE,
  photo_url TEXT NOT NULL DEFAULT '',
  document_url TEXT NOT NULL DEFAULT '',
  status public.account_status NOT NULL DEFAULT 'pending',
  availability public.rider_availability NOT NULL DEFAULT 'available',
  rating NUMERIC(2, 1) NOT NULL DEFAULT 5.0 CHECK (rating BETWEEN 1.0 AND 5.0),
  approved_by UUID REFERENCES public.users(id) ON DELETE SET NULL,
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

-- 13. Delivery Assignments (Maps accepted/packed shop orders to riders & payouts)
CREATE TABLE IF NOT EXISTS public.delivery_assignments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id UUID NOT NULL UNIQUE REFERENCES public.orders(id) ON DELETE CASCADE,
  delivery_partner_id UUID NOT NULL REFERENCES public.delivery_partners(id) ON DELETE RESTRICT,
  assigned_by_mode VARCHAR(30) NOT NULL DEFAULT 'auto_dispatch',
  assignment_status public.assignment_status_type NOT NULL DEFAULT 'assigned',
  distance_km NUMERIC(5, 2) NOT NULL DEFAULT 2.50 CHECK (distance_km >= 0),
  base_fee NUMERIC(8, 2) NOT NULL DEFAULT 35.00 CHECK (base_fee >= 0),
  distance_bonus NUMERIC(8, 2) NOT NULL DEFAULT 0.00 CHECK (distance_bonus >= 0),
  tip_amount NUMERIC(8, 2) NOT NULL DEFAULT 0.00 CHECK (tip_amount >= 0),
  total_payout NUMERIC(8, 2) GENERATED ALWAYS AS (base_fee + distance_bonus + tip_amount) STORED,
  pickup_verified BOOLEAN NOT NULL DEFAULT FALSE,
  cod_collected BOOLEAN NOT NULL DEFAULT FALSE,
  pickup_notes TEXT NOT NULL DEFAULT '',
  delivery_proof_note TEXT NOT NULL DEFAULT '',
  picked_up_at TIMESTAMPTZ,
  delivered_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_delivery_assignments_partner_status
  ON public.delivery_assignments (delivery_partner_id, assignment_status);
CREATE INDEX IF NOT EXISTS idx_delivery_assignments_delivered
  ON public.delivery_assignments (delivery_partner_id, delivered_at DESC);

DROP TRIGGER IF EXISTS trg_delivery_assignments_updated_at ON public.delivery_assignments;
CREATE TRIGGER trg_delivery_assignments_updated_at
  BEFORE UPDATE ON public.delivery_assignments
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();
