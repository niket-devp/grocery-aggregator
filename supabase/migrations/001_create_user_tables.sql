-- ============================================================================
-- 001_create_user_tables.sql
-- FreshCart (Section 5 Schema): Extensions, Helper Functions, Users, Customer Addresses
-- Linked to Supabase Auth (auth.users); zero plain-text passwords stored.
-- ============================================================================

CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- Reusable updated_at timestamp trigger function
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$;

-- 1. users (Profile linked 1:1 to Supabase auth.users)
CREATE TABLE IF NOT EXISTS public.users (
  user_id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  username VARCHAR(60) UNIQUE,
  fullname VARCHAR(150) NOT NULL,
  email VARCHAR(255) UNIQUE NOT NULL,
  phone VARCHAR(15) UNIQUE NOT NULL CHECK (phone ~ '^\d{10,15}$'),
  address TEXT NOT NULL DEFAULT '',
  photo TEXT,
  notification_status BOOLEAN NOT NULL DEFAULT TRUE,
  role VARCHAR(30) NOT NULL DEFAULT 'customer'
    CHECK (role IN ('customer', 'shopkeeper', 'admin', 'delivery_partner')),
  pincode VARCHAR(10) CHECK (pincode IS NULL OR pincode ~ '^\d{6,10}$'),
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_users_role ON public.users (role);
CREATE INDEX IF NOT EXISTS idx_users_pincode ON public.users (pincode);

DROP TRIGGER IF EXISTS trg_users_updated_at ON public.users;
CREATE TRIGGER trg_users_updated_at
  BEFORE UPDATE ON public.users
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

-- Auto-sync new Supabase Auth signups into public.users when metadata is provided
CREATE OR REPLACE FUNCTION public.handle_new_auth_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_role VARCHAR(30);
  v_phone VARCHAR(15);
  v_username VARCHAR(60);
  v_pincode VARCHAR(10);
BEGIN
  v_role := COALESCE(NULLIF(NEW.raw_user_meta_data->>'role', ''), 'customer');
  IF v_role NOT IN ('customer', 'shopkeeper', 'admin', 'delivery_partner') THEN
    v_role := 'customer';
  END IF;

  v_phone := REGEXP_REPLACE(
    COALESCE(NULLIF(NEW.raw_user_meta_data->>'phone', ''), NEW.phone, ''),
    '\D',
    '',
    'g'
  );
  IF LENGTH(v_phone) < 10 THEN
    -- Translate UUID hex characters (a-f) into digits so fallback satisfies ^\d{10,15}$
    v_phone := TRANSLATE(SUBSTRING(REPLACE(NEW.id::TEXT, '-', ''), 1, 10), 'abcdef', '123456');
  ELSE
    v_phone := LEFT(v_phone, 15);
  END IF;

  v_username := COALESCE(
    NULLIF(LEFT(NEW.raw_user_meta_data->>'username', 60), ''),
    LEFT(SPLIT_PART(COALESCE(NEW.email, 'user'), '@', 1), 50) || '_' || SUBSTRING(NEW.id::TEXT, 1, 6)
  );

  v_pincode := REGEXP_REPLACE(COALESCE(NEW.raw_user_meta_data->>'pincode', ''), '\D', '', 'g');
  IF v_pincode !~ '^\d{6,10}$' THEN
    v_pincode := NULL;
  END IF;

  INSERT INTO public.users (
    user_id,
    username,
    fullname,
    email,
    phone,
    address,
    role,
    pincode
  )
  VALUES (
    NEW.id,
    v_username,
    LEFT(COALESCE(NULLIF(NEW.raw_user_meta_data->>'fullname', ''), SPLIT_PART(COALESCE(NEW.email, 'FreshCart User'), '@', 1)), 150),
    COALESCE(NEW.email, NEW.id::TEXT || '@freshcart.local'),
    v_phone,
    COALESCE(NEW.raw_user_meta_data->>'address', ''),
    v_role,
    v_pincode
  )
  ON CONFLICT (user_id) DO NOTHING;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_on_auth_user_created ON auth.users;
CREATE TRIGGER trg_on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_new_auth_user();

-- 2. customer_addresses
CREATE TABLE IF NOT EXISTS public.customer_addresses (
  customer_addresses_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.users(user_id) ON DELETE CASCADE,
  label VARCHAR(20) NOT NULL CHECK (label IN ('Home', 'Office', 'Other')),
  full_name VARCHAR(150) NOT NULL,
  phone VARCHAR(15) NOT NULL CHECK (phone ~ '^\d{10,15}$'),
  street TEXT NOT NULL,
  landmark VARCHAR(150),
  city VARCHAR(100) NOT NULL,
  state VARCHAR(100) NOT NULL,
  pincode VARCHAR(10) NOT NULL CHECK (pincode ~ '^\d{6,10}$'),
  latitude NUMERIC(10, 7),
  longitude NUMERIC(10, 7),
  is_default BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE UNIQUE INDEX IF NOT EXISTS uq_customer_default_address
  ON public.customer_addresses (user_id)
  WHERE is_default = TRUE;

CREATE INDEX IF NOT EXISTS idx_customer_addresses_user
  ON public.customer_addresses (user_id);
CREATE INDEX IF NOT EXISTS idx_customer_addresses_pincode
  ON public.customer_addresses (pincode);

DROP TRIGGER IF EXISTS trg_customer_addresses_updated_at ON public.customer_addresses;
CREATE TRIGGER trg_customer_addresses_updated_at
  BEFORE UPDATE ON public.customer_addresses
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();
