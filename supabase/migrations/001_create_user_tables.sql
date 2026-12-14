-- ============================================================================
-- 001_create_user_tables.sql
-- FreshCart: Extensions, Shared Enums, Trigger Helpers, Users, Saved Addresses
-- Linked cleanly to Supabase Auth (auth.users); zero plain-text passwords stored.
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

-- Shared ENUM types
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'user_role') THEN
    CREATE TYPE public.user_role AS ENUM ('customer', 'admin', 'shopkeeper', 'delivery_partner');
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'account_status') THEN
    CREATE TYPE public.account_status AS ENUM ('pending', 'active', 'inactive');
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'rider_availability') THEN
    CREATE TYPE public.rider_availability AS ENUM ('available', 'offline');
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'pincode_access_type') THEN
    CREATE TYPE public.pincode_access_type AS ENUM ('allowed', 'restricted');
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'approval_status') THEN
    CREATE TYPE public.approval_status AS ENUM ('pending', 'approved', 'rejected');
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'unit_measure') THEN
    CREATE TYPE public.unit_measure AS ENUM ('g', 'kg', 'ml', 'L', 'pcs', 'pack', 'dozen');
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'shop_document_type') THEN
    CREATE TYPE public.shop_document_type AS ENUM (
      'store_photo',
      'gst_certificate',
      'fssai_license',
      'trade_license',
      'owner_id'
    );
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'order_status') THEN
    CREATE TYPE public.order_status AS ENUM (
      'placed',
      'accepted',
      'packed',
      'picked_up',
      'out_for_delivery',
      'delivered',
      'rejected',
      'return_requested',
      'return_approved',
      'returned',
      'replace_requested',
      'replace_approved',
      'replaced'
    );
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'payment_method_type') THEN
    CREATE TYPE public.payment_method_type AS ENUM (
      'Cash on Delivery',
      'UPI',
      'Card',
      'Net Banking'
    );
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'payment_status_type') THEN
    CREATE TYPE public.payment_status_type AS ENUM (
      'pending',
      'authorized',
      'paid',
      'failed',
      'refunded'
    );
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'assignment_status_type') THEN
    CREATE TYPE public.assignment_status_type AS ENUM (
      'assigned',
      'picked_up',
      'out_for_delivery',
      'completed',
      'cancelled'
    );
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'resolution_type') THEN
    CREATE TYPE public.resolution_type AS ENUM ('return', 'replace');
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'resolution_status_type') THEN
    CREATE TYPE public.resolution_status_type AS ENUM (
      'requested',
      'approved',
      'completed',
      'rejected'
    );
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'offer_scope_type') THEN
    CREATE TYPE public.offer_scope_type AS ENUM ('platform', 'category', 'shop', 'product');
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'discount_kind') THEN
    CREATE TYPE public.discount_kind AS ENUM ('percent', 'flat');
  END IF;
END
$$;

-- 1. User Management (Profile linked 1:1 with Supabase auth.users)
CREATE TABLE IF NOT EXISTS public.users (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  role public.user_role NOT NULL DEFAULT 'customer',
  full_name VARCHAR(120) NOT NULL,
  username VARCHAR(60) NOT NULL UNIQUE,
  email VARCHAR(160) NOT NULL UNIQUE,
  phone CHAR(10) NOT NULL CHECK (phone ~ '^\d{10}$'),
  address TEXT NOT NULL DEFAULT '',
  photo_url TEXT NOT NULL DEFAULT '',
  default_pincode CHAR(6) CHECK (default_pincode IS NULL OR default_pincode ~ '^\d{6}$'),
  notifications_enabled BOOLEAN NOT NULL DEFAULT TRUE,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_users_role ON public.users (role);
CREATE INDEX IF NOT EXISTS idx_users_default_pincode ON public.users (default_pincode);

DROP TRIGGER IF EXISTS trg_users_updated_at ON public.users;
CREATE TRIGGER trg_users_updated_at
  BEFORE UPDATE ON public.users
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

-- 2. User Addresses (Customer Saved Addresses)
CREATE TABLE IF NOT EXISTS public.customer_addresses (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  label VARCHAR(50) NOT NULL,
  full_name VARCHAR(120) NOT NULL,
  phone CHAR(10) NOT NULL CHECK (phone ~ '^\d{10}$'),
  street TEXT NOT NULL,
  landmark VARCHAR(160) NOT NULL DEFAULT '',
  city VARCHAR(80) NOT NULL,
  state VARCHAR(80) NOT NULL,
  pincode CHAR(6) NOT NULL CHECK (pincode ~ '^\d{6}$'),
  latitude NUMERIC(9, 6),
  longitude NUMERIC(9, 6),
  is_default BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Guarantee at most one default address per customer
CREATE UNIQUE INDEX IF NOT EXISTS uq_customer_default_address
  ON public.customer_addresses (user_id)
  WHERE is_default = TRUE;

CREATE INDEX IF NOT EXISTS idx_customer_addresses_user ON public.customer_addresses (user_id);
CREATE INDEX IF NOT EXISTS idx_customer_addresses_pincode ON public.customer_addresses (pincode);

DROP TRIGGER IF EXISTS trg_customer_addresses_updated_at ON public.customer_addresses;
CREATE TRIGGER trg_customer_addresses_updated_at
  BEFORE UPDATE ON public.customer_addresses
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();
