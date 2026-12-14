-- ============================================================================
-- 002_create_shop_tables.sql
-- FreshCart: Shopkeeper Store Management & Verification Documents
-- ============================================================================

-- 3. Shop Management
CREATE TABLE IF NOT EXISTS public.shops (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_user_id UUID NOT NULL UNIQUE REFERENCES public.users(id) ON DELETE CASCADE,
  shop_name VARCHAR(140) NOT NULL,
  owner_name VARCHAR(120) NOT NULL,
  generated_username VARCHAR(60) UNIQUE,
  email VARCHAR(160) NOT NULL UNIQUE,
  phone CHAR(10) NOT NULL CHECK (phone ~ '^\d{10}$'),
  gst_number CHAR(15) NOT NULL UNIQUE,
  fssai_license VARCHAR(40) NOT NULL DEFAULT '',
  address TEXT NOT NULL,
  city VARCHAR(80) NOT NULL,
  pincode CHAR(6) NOT NULL CHECK (pincode ~ '^\d{6}$'),
  operating_hours VARCHAR(60) NOT NULL DEFAULT '07:00 AM - 11:00 PM',
  status public.account_status NOT NULL DEFAULT 'pending',
  is_accepting_orders BOOLEAN NOT NULL DEFAULT TRUE,
  approved_by UUID REFERENCES public.users(id) ON DELETE SET NULL,
  approved_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_shops_pincode_status ON public.shops (pincode, status);
CREATE INDEX IF NOT EXISTS idx_shops_status ON public.shops (status);

DROP TRIGGER IF EXISTS trg_shops_updated_at ON public.shops;
CREATE TRIGGER trg_shops_updated_at
  BEFORE UPDATE ON public.shops
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

-- 4. Shop Documents (KYC, Storefront Photo, GST/FSSAI/Trade License Files)
CREATE TABLE IF NOT EXISTS public.shop_documents (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  shop_id UUID NOT NULL REFERENCES public.shops(id) ON DELETE CASCADE,
  document_type public.shop_document_type NOT NULL,
  file_name VARCHAR(255) NOT NULL,
  file_url TEXT NOT NULL,
  verification_status public.approval_status NOT NULL DEFAULT 'pending',
  rejection_note TEXT NOT NULL DEFAULT '',
  uploaded_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (shop_id, document_type)
);

CREATE INDEX IF NOT EXISTS idx_shop_documents_shop_status
  ON public.shop_documents (shop_id, verification_status);
