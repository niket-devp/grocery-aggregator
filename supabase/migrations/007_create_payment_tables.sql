-- ============================================================================
-- 007_create_payment_tables.sql
-- FreshCart: Checkout Payments (Cash on Delivery, UPI, Card, Net Banking)
-- ============================================================================

-- 11. Payments
CREATE TABLE IF NOT EXISTS public.payments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  checkout_batch_id UUID NOT NULL REFERENCES public.checkout_batches(id) ON DELETE CASCADE,
  payment_method public.payment_method_type NOT NULL,
  payment_status public.payment_status_type NOT NULL DEFAULT 'pending',
  amount NUMERIC(10, 2) NOT NULL CHECK (amount >= 0),
  gateway_reference VARCHAR(120) NOT NULL DEFAULT '',
  upi_app VARCHAR(40) NOT NULL DEFAULT '',
  upi_id_masked VARCHAR(120) NOT NULL DEFAULT '',
  card_last4 CHAR(4) CHECK (card_last4 IS NULL OR card_last4 ~ '^\d{4}$'),
  bank_ifsc VARCHAR(16) NOT NULL DEFAULT '',
  paid_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_payments_batch ON public.payments (checkout_batch_id);
CREATE INDEX IF NOT EXISTS idx_payments_status ON public.payments (payment_status);

DROP TRIGGER IF EXISTS trg_payments_updated_at ON public.payments;
CREATE TRIGGER trg_payments_updated_at
  BEFORE UPDATE ON public.payments
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();
