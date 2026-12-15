-- ============================================================================
-- 002_create_shop_tables.sql
-- FreshCart (Section 5 Schema): Shops and Polymorphic KYC Documents
-- ============================================================================

-- 3. shops
CREATE TABLE IF NOT EXISTS public.shops (
  shop_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL UNIQUE REFERENCES public.users(user_id) ON DELETE CASCADE,
  shop_name VARCHAR(150) NOT NULL,
  owner_name VARCHAR(150),
  email VARCHAR(255),
  phone VARCHAR(15) NOT NULL CHECK (phone ~ '^\d{10,15}$'),
  gst_number VARCHAR(20) UNIQUE,
  fssai_licence VARCHAR(50),
  address TEXT NOT NULL,
  city VARCHAR(100) NOT NULL,
  pincode VARCHAR(10) NOT NULL CHECK (pincode ~ '^\d{6,10}$'),
  opening_hours JSONB,
  status VARCHAR(20) NOT NULL DEFAULT 'pending'
    CHECK (status IN ('pending', 'active', 'inactive')),
  is_accepting_orders BOOLEAN NOT NULL DEFAULT TRUE,
  approved_by UUID REFERENCES public.users(user_id) ON DELETE SET NULL,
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

-- 4. documents (Polymorphic KYC documents for shops and delivery_partners)
CREATE TABLE IF NOT EXISTS public.documents (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  documentable_id UUID NOT NULL,
  documentable_type VARCHAR(30) NOT NULL
    CHECK (documentable_type IN ('shop', 'delivery_partner')),
  document_type VARCHAR(50) NOT NULL,
  document_number VARCHAR(100),
  file_name VARCHAR(255) NOT NULL,
  file_url TEXT NOT NULL,
  verification_status VARCHAR(20) NOT NULL DEFAULT 'pending'
    CHECK (verification_status IN ('pending', 'approved', 'rejected')),
  rejection_note TEXT,
  uploaded_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  verified_at TIMESTAMPTZ,
  verified_by UUID REFERENCES public.users(user_id) ON DELETE SET NULL,
  UNIQUE (documentable_id, documentable_type, document_type)
);

CREATE INDEX IF NOT EXISTS idx_documents_owner
  ON public.documents (documentable_type, documentable_id);
CREATE INDEX IF NOT EXISTS idx_documents_verification
  ON public.documents (verification_status);
