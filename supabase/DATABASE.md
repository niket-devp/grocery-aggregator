# FreshCart — Supabase PostgreSQL Database Documentation

## Overview
FreshCart uses **Supabase PostgreSQL** (`public` schema) linked to **Supabase Auth** (`auth.users`) with **Row Level Security (RLS)** enabled on all 25 application tables. No plain-text passwords are stored in application tables; authentication and sessions are handled by Supabase Auth, while Express routes use Supabase JWTs / `service_role` securely on the server.

---

## Migration Inventory

Run migrations in exact numerical order (`001` → `011`):

| Order | File | Tables / Functions / Policies Created |
|---|---|---|
| 1 | `supabase/migrations/001_create_user_tables.sql` | `pgcrypto` extension, `set_updated_at()`, 15 ENUM types, `users`, `customer_addresses` |
| 2 | `supabase/migrations/002_create_shop_tables.sql` | `shops`, `shop_documents` |
| 3 | `supabase/migrations/003_create_product_tables.sql` | `categories`, `master_products`, `product_pincode_rules`, `pincode_neighbors` |
| 4 | `supabase/migrations/004_create_inventory_tables.sql` | `shop_product_permissions`, `product_requests`, `shop_products`, `validate_shop_product_price()`, `get_storefront_products_by_pincode(p_pincode)` |
| 5 | `supabase/migrations/005_create_cart_tables.sql` | `cart_items` |
| 6 | `supabase/migrations/006_create_order_tables.sql` | `checkout_batches`, `orders`, `order_items`, `order_status_history`, `log_order_status_change()`, `accept_shop_order(p_order_id)` |
| 7 | `supabase/migrations/007_create_payment_tables.sql` | `payments` |
| 8 | `supabase/migrations/008_create_delivery_tables.sql` | `delivery_partners`, `delivery_assignments` |
| 9 | `supabase/migrations/009_create_rating_notification_tables.sql` | `product_ratings`, `validate_verified_purchase_rating()`, `stock_notify_requests`, `notifications` |
| 10 | `supabase/migrations/010_create_offer_return_margin_tables.sql` | `returns_replacements`, `offers_discounts`, `margin_configs` |
| 11 | `supabase/migrations/011_enable_rls_policies.sql` | `is_admin()`, `current_shop_id()`, `current_delivery_partner_id()`, RLS enabled + policies across all 25 tables |

---

## Key Architecture & Business-Rule Highlights

### 1. 1-Level Nearest-Pincode Fallback (`get_storefront_products_by_pincode`)
- **Step 1 (Current Pincode)**: Queries active `shop_products` from `shops` matching `shops.pincode = p_pincode`, selecting the lowest `selling_price` per `master_product_id` while prioritizing in-stock offerings (`stock > 0`).
- **Step 2 (Single-Hop Fallback)**: Only when a `master_product_id` has **no** active listing in `p_pincode`, joins **one level** via `pincode_neighbors` (`source_pincode = p_pincode` → `nearest_pincode = shops.pincode`), ordered by lowest `selling_price`, `priority_rank`, and `distance_km`.
- **No Chaining**: Never resolves `nearest_pincode` → `nearest_pincode`. `product_pincode_rules` (`allowed` / `restricted`) are always checked against the customer's requested `p_pincode`.

### 2. Atomic Order Acceptance & Inventory Safety (`accept_shop_order`)
- Acquires a row-level lock (`FOR UPDATE`) on the target `orders` row and ensures `status = 'placed'` and `stock_deducted = FALSE` (blocking duplicate stock deductions).
- Locks/updates each line's `shop_products` row in deterministic UUID order (`WHERE stock >= quantity`), decrementing `stock` and incrementing `reserved_stock`.
- If any line has insufficient stock, the entire transaction rolls back cleanly so `stock` never goes negative (`CHECK (stock >= 0)`).

### 3. Multi-Shop Order Breakdown
- `cart_items` stores `shop_product_id` directly so customers can combine items from multiple shops.
- Checkout inserts one `checkout_batches` + `payments` record and creates one `orders` row per `shop_id`, snapshotting prices in `order_items` and margins in `orders`.

### 4. Verified-Purchase Ratings (`validate_verified_purchase_rating`)
- Trigger checks that the referenced `order_id` belongs to `customer_id`, contains `master_product_id` in `order_items`, and has reached `delivered` (or a post-delivery return/replace state).

### 5. Security & Row Level Security (RLS)
- `users.id` references `auth.users(id) ON DELETE CASCADE` — no password columns exist in application tables.
- Non-recursive `SECURITY DEFINER` helpers (`is_admin()`, `current_shop_id()`, `current_delivery_partner_id()`) restrict reads and writes per role (`customer`, `shopkeeper`, `delivery_partner`, `admin`).
- **Important**: Never expose Supabase `service_role` keys inside `client/` frontend code.

---

## How to Execute Migrations in Supabase SQL Editor

1. Open your Supabase project dashboard and go to **SQL Editor** → **New query**.
2. Execute each migration file **one by one in order** (`001` through `011`):
   1. `supabase/migrations/001_create_user_tables.sql`
   2. `supabase/migrations/002_create_shop_tables.sql`
   3. `supabase/migrations/003_create_product_tables.sql`
   4. `supabase/migrations/004_create_inventory_tables.sql`
   5. `supabase/migrations/005_create_cart_tables.sql`
   6. `supabase/migrations/006_create_order_tables.sql`
   7. `supabase/migrations/007_create_payment_tables.sql`
   8. `supabase/migrations/008_create_delivery_tables.sql`
   9. `supabase/migrations/009_create_rating_notification_tables.sql`
   10. `supabase/migrations/010_create_offer_return_margin_tables.sql`
   11. `supabase/migrations/011_enable_rls_policies.sql`
3. After `011` succeeds, verify in **Table Editor** / **Database → Tables** that all **25 tables** appear in `public` with **RLS enabled** (shield badge active).
4. Optional CLI alternative (once linked via Supabase CLI):
   ```bash
   supabase db push
   ```
