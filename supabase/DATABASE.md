# FreshCart — Supabase PostgreSQL Database Documentation (26-Table Schema)

## Overview
FreshCart uses **Supabase PostgreSQL** (`public` schema) aligned with **Section 5 of the Project Requirements Specification** and integrated directly with **Supabase Auth** (`auth.users`) and **Row Level Security (RLS)** across all **26 tables**. No plain-text passwords are stored in application tables.

---

## Migration Inventory

Execute migrations in exact numerical order (`001` → `011`), followed optionally by `seed.sql`:

| Order | File | Objects Created |
|---|---|---|
| 1 | `supabase/migrations/001_create_user_tables.sql` | `pgcrypto`, `set_updated_at()`, `handle_new_auth_user()`, `users`, `customer_addresses` |
| 2 | `supabase/migrations/002_create_shop_tables.sql` | `shops`, `documents` (polymorphic KYC for `shop` & `delivery_partner`) |
| 3 | `supabase/migrations/003_create_product_tables.sql` | `categories`, `master_products`, `product_pincode_rules`, `pincode_neighbors` (1-level fallback) |
| 4 | `supabase/migrations/004_create_inventory_tables.sql` | `shop_products`, `shop_product_permissions`, `product_requests`, `validate_shop_product_pricing()`, `get_storefront_products_by_pincode(p_pincode)` |
| 5 | `supabase/migrations/005_create_cart_tables.sql` | `cart`, `cart_items` |
| 6 | `supabase/migrations/006_create_order_tables.sql` | `orders`, `shop_orders`, `order_items`, `order_status_history`, `log_order_status_change()`, `accept_shop_order(p_shop_order_id)` |
| 7 | `supabase/migrations/007_create_payment_tables.sql` | `payments` |
| 8 | `supabase/migrations/008_create_delivery_tables.sql` | `delivery_partners`, `delivery_assignments` |
| 9 | `supabase/migrations/009_create_rating_notification_tables.sql` | `product_ratings`, `validate_verified_purchase_rating()`, `notifications`, `stock_notify_requests` |
| 10 | `supabase/migrations/010_create_offer_return_margin_tables.sql` | `returns_replacements`, `offers_discounts`, `margin_configs` |
| 11 | `supabase/migrations/011_enable_rls_policies.sql` | `is_admin()`, `current_shop_id()`, `current_delivery_partner_id()`, RLS enabled + policies on all 26 tables |
| 12 | `supabase/migrations/012_grant_permissions.sql` | Schema, table, sequence, and RPC `GRANT` privileges for `anon`, `authenticated`, and `service_role` |
| 13 | `supabase/seed.sql` | Categories, 10 master products, pincode rules, 1-level pincode neighbors, margins, sample offer |

---

## Key Architecture & Business Rules

1. **Supabase Auth Synchronization (`001`)**:
   - `public.users.user_id` references `auth.users(id) ON DELETE CASCADE`.
   - `trg_on_auth_user_created` automatically creates a matching `public.users` row whenever a user signs up via Supabase Auth (`raw_user_meta_data` can pass `role`, `fullname`, `username`, `phone`, `address`, `pincode`).
2. **1-Level Nearest-Pincode Lookup (`003` & `004`)**:
   - `get_storefront_products_by_pincode(p_pincode)` checks shops in `p_pincode` first (`is_nearest_fallback = FALSE`).
   - Only when a master product has **no** active listing in `p_pincode`, it joins **one level** via `pincode_neighbors` (`source_pincode = p_pincode` → `nearest_pincode`) without recursive nearest-of-nearest chaining.
   - `product_pincode_rules` (`allowed` / `blocked`) is always evaluated against the customer's requested `p_pincode`.
3. **Atomic Order Acceptance & Inventory Safety (`006`)**:
   - `accept_shop_order(p_shop_order_id)` locks `shop_orders` `FOR UPDATE`, prevents duplicate deduction via `stock_deducted`, locks/updates `shop_products` rows in deterministic UUID order (`WHERE stock >= quantity`), and rolls back cleanly if stock is insufficient.
4. **Shop Breakdown, Invoices & Margins (`006`, `007`, `010`)**:
   - `orders` tracks parent checkout details (`invoice_number`, `tax_amount`, `expected_delivery_at`, `settlement_status`, margin amounts) while `shop_orders` preserves per-shop status and subtotals.
   - `margin_configs` enforces `platform_percent + shopkeeper_percent + delivery_percent = 100.00` with a single global default (`category_id IS NULL`) plus optional category overrides.
5. **Security & Secrets**:
   - All **26 tables** enforce Row Level Security (`011`).
   - Never expose Supabase `service_role` keys inside `frontend/` frontend code.

---

## How to Execute in Supabase SQL Editor

1. Open your **Supabase Dashboard** → **SQL Editor** → **New query**.
2. Execute `supabase/migrations/001_create_user_tables.sql` through `012_grant_permissions.sql` **one by one in numeric order**.
3. Run `supabase/seed.sql` to populate sample categories, master products, pincode rules, 1-level pincode neighbors, margins, and offers.
4. Confirm in **Database → Tables** that all **26 tables** appear in `public` with RLS enabled.
