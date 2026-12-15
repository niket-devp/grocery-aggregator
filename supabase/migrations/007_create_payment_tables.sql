-- ============================================================================
-- 007_create_payment_tables.sql
-- FreshCart (Section 5 Schema): Payments (COD, UPI, Card, Net Banking)
-- ============================================================================

-- 17. payments
CREATE TABLE IF NOT EXISTS public.payments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id UUID NOT NULL REFERENCES public.orders(id) ON DELETE CASCADE,
  payment_method VARCHAR(30) NOT NULL
    CHECK (payment_method IN ('COD', 'UPI', 'Card', 'Net Banking')),
  amount NUMERIC(10, 2) NOT NULL CHECK (amount > 0),
  upi_app VARCHAR(50),
  upi_id_masked VARCHAR(100),
  card_last4 CHAR(4) CHECK (card_last4 IS NULL OR card_last4 ~ '^\d{4}$'),
  bank_ifsc VARCHAR(11),
  transaction_id VARCHAR(150) UNIQUE,
  payment_status VARCHAR(20) NOT NULL DEFAULT 'pending'
    CHECK (payment_status IN ('pending', 'successful', 'failed', 'refunded')),
  paid_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_payments_order ON public.payments (order_id);
CREATE INDEX IF NOT EXISTS idx_payments_status ON public.payments (payment_status);

DROP TRIGGER IF EXISTS trg_payments_updated_at ON public.payments;
CREATE TRIGGER trg_payments_updated_at
  BEFORE UPDATE ON public.payments
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();
