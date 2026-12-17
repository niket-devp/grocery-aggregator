# FreshCart API — Complete Postman Manual Testing Guide (All 84 Endpoints)

Follow this guide from top to bottom in **Postman** to test all **84 REST API endpoints** across all 7 modules (`Health`, `Auth & Notifications`, `Uploads`, `Admin`, `Shopkeeper`, `Delivery Partner`, and `Customer`).

---

## 0. One-Time Setup Before Opening Postman

### 1. Start the Backend Server
```powershell
cd backend
npm run dev
```
Expected console output:
`FreshCart API server running on http://localhost:5000`

### 2. Optional: Seed Starter Categories, Products & Coupon in Supabase
Open **Supabase Dashboard → SQL Editor → New query**, paste [seed.sql](../supabase/seed.sql), and click **Run**.
This pre-loads 5 categories, 10 master products, pincode rules/neighbors (`411001`, `411004`, `411038`, `400001`, `400005`), margins, and coupon code **`FRESH50`**.

### 3. Create Postman Collection & Variables
Create a Postman Collection named **FreshCart API** → open **Variables** tab and add:

| Variable | Value |
| :--- | :--- |
| `baseUrl` | `http://localhost:5000/api` |
| `customerToken` | *(leave blank)* |
| `adminToken` | *(leave blank)* |
| `shopToken` | *(leave blank)* |
| `riderToken` | *(leave blank)* |
| `categoryId` | *(paste from Supabase `categories` table or step B.1)* |
| `masterProductId` | *(copied from step 4.2)* |
| `spareMasterProductId` | *(copied from step 4.3)* |
| `shopProductId` | *(copied from step 5.7)* |
| `zeroStockProductId` | *(copied from step 5.8)* |
| `shopId` | *(copied from step 3.1)* |
| `spareShopId` | *(copied from step 3.2)* |
| `partnerId` | *(copied from step 3.3)* |
| `docId` | *(copied from step 4.10)* |
| `permissionId` | *(copied from step 5.4)* |
| `productRequestId` | *(copied from step 5.5)* |
| `neighborId` | *(copied from step 4.7)* |
| `notificationId` | *(copied from step 2.8)* |
| `uploadPath` | *(copied from step 8.1)* |
| `addressId` | *(copied from step 7.4)* |
| `cartItemId` | *(copied from step 7.8)* |
| `orderId` | *(copied from step 7.13)* |
| `orderItemId` | *(copied from step 7.15)* |
| `shopOrderId` | *(copied from step 5.11)* |
| `assignmentId` | *(copied from step 6.3)* |
| `returnId` | *(copied from step 7.18)* |

> **Headers rule for every POST / PATCH / PUT / DELETE request:**
> `Content-Type: application/json`
>
> **Authorization rule for protected endpoints:**
> In Postman **Authorization** tab → **Type: Bearer Token** → Token: `{{customerToken}}` / `{{adminToken}}` / `{{shopToken}}` / `{{riderToken}}` as labeled on each request.

---

## Module 1: Health (`1` API)

### 1.1 Check Server & Supabase Connection
- **Method & URL:** `GET {{baseUrl}}/health`
- **Auth:** None
- **Expected (`200`):** `"supabaseConfigured": true`, `"databaseConnected": true`.

---

## Module 2: Auth, Profile & Notifications (`9` APIs)

> **Important Rule:** All signups default to `customer`. You will promote the Admin account in SQL (Step 2.2), and Shopkeeper / Delivery Partner roles upgrade automatically when Admin approves them in Step 4.

### 2.1 Sign Up the 4 Test Accounts (`POST /api/auth/signup`)
Run **`POST {{baseUrl}}/auth/signup`** 4 times with these exact bodies:

1. **Customer User**
```json
{
  "firstName": "Aarav",
  "lastName": "Customer",
  "username": "aarav_cust",
  "email": "aarav.cust@freshcart.in",
  "phone": "9876500001",
  "password": "Password@123",
  "confirmPassword": "Password@123",
  "address": "45 JM Road, Pune",
  "pincode": "411001"
}
```
2. **Admin User** *(save `data.user.user_id` as `adminUserId`)*
```json
{
  "firstName": "Vikram",
  "lastName": "Admin",
  "username": "vikram_admin",
  "email": "vikram.admin@freshcart.in",
  "phone": "9876500002",
  "password": "Password@123",
  "confirmPassword": "Password@123",
  "pincode": "411001"
}
```
3. **Shopkeeper User**
```json
{
  "firstName": "Ramesh",
  "lastName": "Owner",
  "username": "ramesh_shop",
  "email": "ramesh.shop@freshcart.in",
  "phone": "9876500003",
  "password": "Password@123",
  "confirmPassword": "Password@123",
  "pincode": "411001"
}
```
4. **Delivery Partner User**
```json
{
  "firstName": "Rohan",
  "lastName": "Rider",
  "username": "rohan_rider",
  "email": "rohan.rider@freshcart.in",
  "phone": "9876500004",
  "password": "Password@123",
  "confirmPassword": "Password@123",
  "pincode": "411001"
}
```
*(Save `aarav_cust`'s `data.user.user_id` if needed for customer status toggle in Admin step 4.12.)*

### 2.2 Promote Admin Account in Supabase SQL Editor
Run this SQL once in Supabase:
```sql
UPDATE public.users
SET role = 'admin'
WHERE email = 'vikram.admin@freshcart.in';
```

### 2.3 Login All 4 Users (`POST /api/auth/login`)
Run **`POST {{baseUrl}}/auth/login`** (`No Auth`) for each user and copy `data.accessToken` into `customerToken`, `adminToken`, `shopToken`, and `riderToken`:

```json
{
  "identifier": "aarav_cust",
  "password": "Password@123"
}
```
*(You can log in with either `username` or `email` inside `identifier`.)*

### 2.4 Get Logged-In Profile (`GET /api/auth/profile`)
- **Method & URL:** `GET {{baseUrl}}/auth/profile`
- **Auth:** `Bearer {{customerToken}}`

### 2.5 Update Profile (`PATCH /api/auth/profile`)
- **Method & URL:** `PATCH {{baseUrl}}/auth/profile`
- **Auth:** `Bearer {{customerToken}}`
- **Body:**
```json
{
  "fullname": "Aarav S. Customer",
  "phone": "9876500011",
  "address": "Flat 302, JM Road, Pune",
  "pincode": "411001",
  "notificationStatus": true
}
```

### 2.6 Change Password (`POST /api/auth/change-password`)
- **Method & URL:** `POST {{baseUrl}}/auth/change-password`
- **Auth:** `Bearer {{customerToken}}`
- **Body:**
```json
{
  "currentPassword": "Password@123",
  "newPassword": "Password@456"
}
```
> **Note:** Returns `401` (`Current password is incorrect.`) if `currentPassword` does not match. On success, response returns a fresh `data.accessToken` — update `{{customerToken}}` with it or log in again with `"password": "Password@456"`.

### 2.7 Forgot Password (`POST /api/auth/forgot-password`)
- **Method & URL:** `POST {{baseUrl}}/auth/forgot-password`
- **Auth:** None
- **Body:**
```json
{
  "email": "aarav.cust@freshcart.in"
}
```

### 2.8 List Notifications (`GET /api/auth/notifications`)
- **Method & URL:** `GET {{baseUrl}}/auth/notifications?unreadOnly=false`
- **Auth:** `Bearer {{shopToken}}` *(or `{{customerToken}}` / `{{riderToken}}`)*
- *(Run this again after Admin approves shop/low-stock in Step 4/5 and copy an item `id` → `{{notificationId}}`.)*

### 2.9 Mark Notification Read (`PATCH /api/auth/notifications/:id/read`)
- **Method & URL:** `PATCH {{baseUrl}}/auth/notifications/{{notificationId}}/read`
- **Auth:** `Bearer {{shopToken}}`

### 2.10 Logout (`POST /api/auth/logout`)
- **Method & URL:** `POST {{baseUrl}}/auth/logout`
- **Auth:** `Bearer {{customerToken}}` *(Returns `{ "loggedOut": true }`; client clears token. Skip deleting token in Postman while testing the steps below.)*

---

## Module 3: Onboarding Registration First (`Shopkeeper` & `Delivery Partner`)

Run these registrations **before** Admin approves them in Module 4:

### 3.1 Register Primary Shop (`POST /api/shopkeeper/register`)
- **Method & URL:** `POST {{baseUrl}}/shopkeeper/register`
- **Auth:** `Bearer {{shopToken}}`
- **Body:**
```json
{
  "shopName": "Green Valley Mart",
  "ownerName": "Ramesh Owner",
  "email": "ramesh.shop@freshcart.in",
  "phone": "9876500003",
  "gstNumber": "27ABCDE1234F1Z5",
  "fssaiLicence": "FSSAI-2026-001122",
  "address": "12 FC Road, Deccan",
  "city": "Pune",
  "pincode": "411001",
  "openingHours": {
    "open": "07:00",
    "close": "22:30"
  },
  "documents": [
    {
      "documentType": "gst_certificate",
      "documentNumber": "27ABCDE1234F1Z5",
      "fileName": "gst-cert.pdf",
      "fileUrl": "https://example.com/gst-cert.pdf"
    }
  ]
}
```
→ Copy `data.shop.shop_id` → **`{{shopId}}`**.

### 3.2 Optional Spare Shop for Reassign / Delete Test (`POST /api/shopkeeper/register`)
Sign up + log in one extra user (`spare_shop` / token `{{spareShopToken}}`) and call `POST {{baseUrl}}/shopkeeper/register`:
```json
{
  "shopName": "Spare Fresh Mart",
  "address": "88 Baner Road",
  "city": "Pune",
  "pincode": "411001",
  "phone": "9876500009"
}
```
→ Copy `data.shop.shop_id` → **`{{spareShopId}}`**.

### 3.3 Register Delivery Partner (`POST /api/delivery/register`)
- **Method & URL:** `POST {{baseUrl}}/delivery/register`
- **Auth:** `Bearer {{riderToken}}`
- **Body:**
```json
{
  "name": "Rohan Rider",
  "phone": "9876500004",
  "city": "Pune",
  "pincode": "411001",
  "vehicleType": "Bike",
  "vehicleNumber": "MH12AB4567",
  "licenseNumber": "DL-1420200012345",
  "bankAccountLast4": "4321",
  "bankIfsc": "HDFC0001234",
  "documents": [
    {
      "documentType": "driving_license",
      "documentNumber": "DL-1420200012345",
      "fileName": "dl.pdf",
      "fileUrl": "https://example.com/dl.pdf"
    }
  ]
}
```
→ Copy `data.deliveryPartner.id` → **`{{partnerId}}`**.

---

## Module 4: Admin Portal (`29` APIs — All Require `Bearer {{adminToken}}`)

> Check Supabase `categories` table (or copy a `category_id` returned by `4.1`) into **`{{categoryId}}`**.

### 4.1 List Master Products & Categories (`GET /api/admin/products`)
- **Method & URL:** `GET {{baseUrl}}/admin/products`
→ Copy any `category_id` from `data.categories[0].category_id` → **`{{categoryId}}`**.

### 4.2 Create Master Product (`POST /api/admin/products`)
- **Method & URL:** `POST {{baseUrl}}/admin/products`
- **Body:**
```json
{
  "categoryId": "{{categoryId}}",
  "name": "Fresh Shimla Apples Postman",
  "unit": "1 kg",
  "mrp": 180,
  "threshold": 5,
  "description": "Crisp mountain apples",
  "imageUrl": "https://example.com/apples.png"
}
```
→ Copy `data.product.master_products_id` → **`{{masterProductId}}`**.

### 4.3 Create Spare Master Product for Delete Test (`POST /api/admin/products`)
```json
{
  "categoryId": "{{categoryId}}",
  "name": "Temp Item To Delete",
  "unit": "500 g",
  "mrp": 50,
  "threshold": 3
}
```
→ Copy `data.product.master_products_id` → **`{{spareMasterProductId}}`**.

### 4.4 Update Master Product (`PATCH /api/admin/products/:productId`)
- **Method & URL:** `PATCH {{baseUrl}}/admin/products/{{masterProductId}}`
- **Body:**
```json
{
  "mrp": 190,
  "threshold": 6,
  "status": "active"
}
```

### 4.5 Delete Master Product (`DELETE /api/admin/products/:productId`)
- **Method & URL:** `DELETE {{baseUrl}}/admin/products/{{spareMasterProductId}}`

### 4.6 Set Product Pincode Access Rule (`PUT /api/admin/products/:productId/pincode-rules`)
- **Method & URL:** `PUT {{baseUrl}}/admin/products/{{masterProductId}}/pincode-rules`
- **Body:**
```json
{
  "pincode": "411001",
  "accessType": "allowed"
}
```
*(Try `"accessType": "blocked"` for `"400001"` to test restriction!)*

### 4.7 Add 1-Level Nearest Pincode Neighbor (`POST /api/admin/pincode-neighbors`)
- **Method & URL:** `POST {{baseUrl}}/admin/pincode-neighbors`
- **Body:**
```json
{
  "sourcePincode": "411099",
  "nearestPincode": "411001",
  "distanceKm": 2.4,
  "priorityRank": 1,
  "isActive": true
}
```
→ Copy `data.neighbor.pincode_neighbors_id` → **`{{neighborId}}`**.

### 4.8 List Pincode Neighbors (`GET /api/admin/pincode-neighbors`)
- **Method & URL:** `GET {{baseUrl}}/admin/pincode-neighbors?sourcePincode=411099`

### 4.9 Delete Pincode Neighbor (`DELETE /api/admin/pincode-neighbors/:id`)
- **Method & URL:** `DELETE {{baseUrl}}/admin/pincode-neighbors/{{neighborId}}`

### 4.10 List & Verify KYC Documents (`GET /api/admin/documents`, `PATCH /api/admin/documents/:docId/verify`)
1. `GET {{baseUrl}}/admin/documents?type=shop&status=pending` → copy `data.documents[0].id` → **`{{docId}}`**.
2. `PATCH {{baseUrl}}/admin/documents/{{docId}}/verify`:
```json
{
  "status": "approved",
  "rejectionNote": ""
}
```

### 4.11 List, Approve & Manage Shopkeepers (`GET`, `PATCH`, `DELETE /api/admin/shopkeepers...`)
1. `GET {{baseUrl}}/admin/shopkeepers?status=pending`
2. Approve shopkeeper (`active`): `PATCH {{baseUrl}}/admin/shopkeepers/{{shopId}}/status`
```json
{
  "status": "active"
}
```
*(Also approve `{{spareShopId}}` if testing reassign later.)*
3. `DELETE {{baseUrl}}/admin/shopkeepers/<unreferenced_shop_id>` *(Test on a newly created spare shop that has no orders yet; shops with orders are protected by `ON DELETE RESTRICT`.)*

### 4.12 List & Toggle Customers (`GET /api/admin/customers`, `PATCH /api/admin/customers/:userId/status`)
1. `GET {{baseUrl}}/admin/customers` → copy `aarav_cust` `user_id`.
2. `PATCH {{baseUrl}}/admin/customers/<customer_user_id>/status`:
```json
{
  "isActive": true
}
```

### 4.13 List & Approve Delivery Partners (`GET /api/admin/delivery-partners`, `PATCH /api/admin/delivery-partners/:partnerId/status`)
1. `GET {{baseUrl}}/admin/delivery-partners?status=pending`
2. Approve partner: `PATCH {{baseUrl}}/admin/delivery-partners/{{partnerId}}/status`
```json
{
  "status": "active"
}
```

### 4.14 Get & Save Margins (`GET /api/admin/margins`, `PUT /api/admin/margins`)
1. `GET {{baseUrl}}/admin/margins`
2. `PUT {{baseUrl}}/admin/margins`:
```json
{
  "categoryId": "{{categoryId}}",
  "platformPercent": 12,
  "shopkeeperPercent": 78,
  "deliveryPercent": 10
}
```
*(Use `"categoryId": null` for the global default margin; percentages must sum to `100`.)*

> **Pause Admin here → Run Shopkeeper steps 5.1 to 5.8, then come back for Admin steps 4.15 to 4.20!**

### 4.15 View Selling Permissions & Product Requests (`GET /api/admin/requests`)
- **Method & URL:** `GET {{baseUrl}}/admin/requests`

### 4.16 Approve/Reject Selling Permission (`PATCH /api/admin/permissions/:id`)
- **Method & URL:** `PATCH {{baseUrl}}/admin/permissions/{{permissionId}}`
- **Body:**
```json
{
  "status": "approved"
}
```

### 4.17 Approve/Reject New Product Request (`PATCH /api/admin/product-requests/:id`)
- **Method & URL:** `PATCH {{baseUrl}}/admin/product-requests/{{productRequestId}}`
- **Body:**
```json
{
  "status": "approved"
}
```
*(Automatically creates the new `master_products` item and grants selling permission to that shop.)*

### 4.18 Monitor Shop Stock & Send Low-Stock Alert (`GET /api/admin/stock`, `POST /api/admin/stock/notify`)
1. `GET {{baseUrl}}/admin/stock?shopId={{shopId}}&lowStockOnly=false`
2. `POST {{baseUrl}}/admin/stock/notify`:
```json
{
  "shopId": "{{shopId}}",
  "productName": "Fresh Shimla Apples Postman",
  "stock": 2,
  "threshold": 6
}
```

### 4.19 Admin Orders, Reassign & Assign Delivery *(Run after Customer places order in Module 7)*
1. `GET {{baseUrl}}/admin/orders`
2. `POST {{baseUrl}}/admin/orders/{{orderId}}/reassign`:
```json
{
  "newShopId": "{{spareShopId}}",
  "reason": "High load at primary store"
}
```
*(Note: Test reassign on a separate `placed` order so it doesn't interfere with your main fulfillment order!)*
3. `POST {{baseUrl}}/admin/orders/{{orderId}}/assign-delivery`:
```json
{
  "deliveryPartnerId": "{{partnerId}}",
  "baseFee": 40
}
```

### 4.20 Revenue Report & Mark Settlement Paid (`GET /api/admin/reports/revenue`, `PATCH /api/admin/orders/:orderId/settlement-paid`)
1. `GET {{baseUrl}}/admin/reports/revenue?from=2026-01-01&to=2026-12-31&shopId={{shopId}}`
2. `PATCH {{baseUrl}}/admin/orders/{{orderId}}/settlement-paid` *(no body needed)*

---

## Module 5: Shopkeeper Portal (`16` APIs — Require `Bearer {{shopToken}}` after Admin Approval)

*(Step 5.1 `POST /shopkeeper/register` was already run in Module 3.)*

### 5.1 Get & Update Shop Profile (`GET / PATCH /api/shopkeeper/profile`)
1. `GET {{baseUrl}}/shopkeeper/profile`
2. `PATCH {{baseUrl}}/shopkeeper/profile`:
```json
{
  "shopName": "Green Valley Mart",
  "phone": "9876500003",
  "address": "12 FC Road, Deccan",
  "isAcceptingOrders": true
}
```

### 5.2 View Common Admin Catalog (`GET /api/shopkeeper/catalog`)
- **Method & URL:** `GET {{baseUrl}}/shopkeeper/catalog`

### 5.3 Request Selling Permission (`POST /api/shopkeeper/permissions/request`)
- **Method & URL:** `POST {{baseUrl}}/shopkeeper/permissions/request`
- **Body:**
```json
{
  "masterProductId": "{{masterProductId}}"
}
```
→ Copy `data.permission.id` → **`{{permissionId}}`**.

### 5.4 Request a New Custom Product (`POST /api/shopkeeper/product-requests`)
- **Method & URL:** `POST {{baseUrl}}/shopkeeper/product-requests`
- **Body:**
```json
{
  "productName": "Alphonso Mangoes Box",
  "categoryId": "{{categoryId}}",
  "unitLabel": "1 kg",
  "proposedMrp": 350,
  "proposedDiscount": 20,
  "notes": "Ratnagiri Alphonso seasonal pack"
}
```
→ Copy `data.productRequest.id` → **`{{productRequestId}}`**. *(Now run Admin 4.15–4.17 to approve these!)*

### 5.5 Add Product to Store (`POST /api/shopkeeper/products`)
- **Method & URL:** `POST {{baseUrl}}/shopkeeper/products`
- **Body:**
```json
{
  "masterProductsId": "{{masterProductId}}",
  "quantity": "1 kg",
  "mrp": 180,
  "discount": 20,
  "stock": 25,
  "minStock": 5,
  "isActive": true
}
```
→ Copy `data.product.shop_products_id` → **`{{shopProductId}}`**.

Also add a zero-stock variant (`quantity: "500 g"`, `mrp: 95`, `discount: 5`, `stock: 0`) and copy its ID → **`{{zeroStockProductId}}`** for Customer out-of-stock notify + delete tests.

### 5.6 List, Update & Delete Store Products (`GET`, `PATCH`, `DELETE /api/shopkeeper/products`)
1. `GET {{baseUrl}}/shopkeeper/products`
2. `PATCH {{baseUrl}}/shopkeeper/products/{{shopProductId}}`:
```json
{
  "discount": 25,
  "stock": 30,
  "minStock": 5
}
```
3. `DELETE {{baseUrl}}/shopkeeper/products/{{zeroStockProductId}}` *(run after testing `POST /api/customer/products/:shopProductId/notify` in step 7.3)*.

### 5.7 Orders & Fulfillment *(Run after Customer places Order in step 7.13)*
1. `GET {{baseUrl}}/shopkeeper/orders?tab=new` → copy `data.orders[0].id` → **`{{shopOrderId}}`**.
2. **Accept Order** (atomic stock deduction + auto-notifies online rider):
   `POST {{baseUrl}}/shopkeeper/orders/{{shopOrderId}}/accept`
3. **Update Order Status** (`preparing` / `ready_for_pickup` / `packed`):
   `PATCH {{baseUrl}}/shopkeeper/orders/{{shopOrderId}}/status`
```json
{
  "status": "packed"
}
```
4. **Reject Order** *(test on a separate `placed` order)*:
   `POST {{baseUrl}}/shopkeeper/orders/<other_shop_order_id>/reject`
```json
{
  "reason": "Item damaged in store"
}
```

### 5.8 Receive Returned Order & Sales Report (`POST /returns/:returnId/receive`, `GET /reports/sales`)
1. *(Run after Customer requests return in 7.18)*:
   `POST {{baseUrl}}/shopkeeper/returns/{{returnId}}/receive` *(verifies shop ownership, increments stock, marks order returned)*.
2. `GET {{baseUrl}}/shopkeeper/reports/sales?from=2026-01-01&to=2026-12-31`

---

## Module 6: Delivery Partner Portal (`8` APIs — Require `Bearer {{riderToken}}` after Admin Approval)

*(Step 6.1 `POST /delivery/register` was already run in Module 3.)*

### 6.1 Get & Update Rider Profile (`GET / PATCH /api/delivery/profile`)
1. `GET {{baseUrl}}/delivery/profile`
2. **Go Online (`available`)** *(Do this **before** Shopkeeper clicks Accept in step 5.7!)*:
   `PATCH {{baseUrl}}/delivery/profile`
```json
{
  "availability": "available"
}
```

### 6.2 List Assigned Requests (`GET /api/delivery/assignments`)
- **Method & URL:** `GET {{baseUrl}}/delivery/assignments`
*(Optional `?status=requests` / `active` / `completed` / `cancelled`)*
→ Copy `data.assignments[0].id` → **`{{assignmentId}}`**.

### 6.3 Accept or Reject Delivery Request (`POST /api/delivery/assignments/:assignmentId/respond`)
- **Method & URL:** `POST {{baseUrl}}/delivery/assignments/{{assignmentId}}/respond`
- **Body:**
```json
{
  "action": "accept"
}
```

### 6.4 Confirm Pickup from Shop (`POST /api/delivery/assignments/:assignmentId/pickup`)
- **Method & URL:** `POST {{baseUrl}}/delivery/assignments/{{assignmentId}}/pickup`
- **Body:**
```json
{
  "pickupNotes": "Sealed crate collected cleanly"
}
```

### 6.5 Confirm Delivery & Collect COD (`POST /api/delivery/assignments/:assignmentId/deliver`)
- **Method & URL:** `POST {{baseUrl}}/delivery/assignments/{{assignmentId}}/deliver`
- **Body:**
```json
{
  "codCollected": true,
  "deliveryProofNote": "Delivered to customer at door"
}
```

### 6.6 View Earnings (`GET /api/delivery/earnings`)
- **Method & URL:** `GET {{baseUrl}}/delivery/earnings?from=2026-01-01&to=2026-12-31`

---

## Module 7: Customer Storefront, Cart & Orders (`19` APIs)

### 7.1 Browse Products by Pincode (`GET /api/customer/products`) *(Public)*
- **Method & URL:** `GET {{baseUrl}}/customer/products?pincode=411001&page=1&sort=lowest_price`
*(Optional query filters: `&q=apple`, `&category=fruits`, `&unit=kg`. Also try `?pincode=411099` if neighbor mapping exists to see `isNearestFallback: true`!)*

### 7.2 Product Details & Reviews (`GET /api/customer/products/:shopProductId`) *(Public)*
- **Method & URL:** `GET {{baseUrl}}/customer/products/{{shopProductId}}`

### 7.3 Subscribe Out-of-Stock Alert (`POST /api/customer/products/:shopProductId/notify`)
- **Method & URL:** `POST {{baseUrl}}/customer/products/{{zeroStockProductId}}/notify`
- **Auth:** `Bearer {{customerToken}}`
- **Body:**
```json
{
  "pincode": "411001"
}
```

### 7.4–7.7 Saved Addresses CRUD (`Bearer {{customerToken}}`)
1. **Create Address (`POST {{baseUrl}}/customer/addresses`)**:
```json
{
  "label": "Home",
  "fullName": "Aarav Customer",
  "phone": "9876500001",
  "street": "45 JM Road, Shivajinagar",
  "landmark": "Near Metro Station",
  "city": "Pune",
  "state": "Maharashtra",
  "pincode": "411001",
  "isDefault": true
}
```
→ Copy `data.address.customer_addresses_id` → **`{{addressId}}`**.
2. **List Addresses:** `GET {{baseUrl}}/customer/addresses`
3. **Update Address:** `PATCH {{baseUrl}}/customer/addresses/{{addressId}}`
```json
{
  "landmark": "Opposite Central Mall"
}
```
4. **Delete Address** *(run at the very end)*: `DELETE {{baseUrl}}/customer/addresses/{{addressId}}`

### 7.8–7.11 Shopping Cart (`Bearer {{customerToken}}`)
1. **Add Item (`POST {{baseUrl}}/customer/cart/items`)**:
```json
{
  "shopProductId": "{{shopProductId}}",
  "quantity": 1
}
```
→ Copy `data.item.cart_items_id` → **`{{cartItemId}}`**.
2. **Update Quantity (`PATCH {{baseUrl}}/customer/cart/items/{{cartItemId}}`)**:
```json
{
  "quantity": 2
}
```
*(Try setting `"quantity": 9999` to verify `409 INSUFFICIENT_STOCK` protection!)*
3. **View Cart & Totals (`GET {{baseUrl}}/customer/cart`)**
4. **Delete Cart Item (`DELETE {{baseUrl}}/customer/cart/items/{{cartItemId}}`)** *(Run to test delete, then re-add an item before Checkout below.)*

### 7.12 Validate Coupon (`POST /api/customer/offers/validate`)
- **Method & URL:** `POST {{baseUrl}}/customer/offers/validate`
- **Auth:** `Bearer {{customerToken}}`
- **Body:**
```json
{
  "code": "FRESH50",
  "subtotal": 600
}
```

### 7.13 Place Order / Checkout (`POST /api/customer/orders/checkout`)
- **Method & URL:** `POST {{baseUrl}}/customer/orders/checkout`
- **Auth:** `Bearer {{customerToken}}`
- **COD Body:**
```json
{
  "addressId": "{{addressId}}",
  "paymentMethod": "COD"
}
```
*(Alternative payment examples:)*
- **UPI:** `"paymentMethod": "UPI", "paymentDetails": { "upiId": "aarav@okaxis", "upiApp": "GPay" }`
- **Card:** `"paymentMethod": "Card", "paymentDetails": { "cardNumber": "1234567890123456", "expiry": "08/28", "cvv": "123" }`
- **Net Banking:** `"paymentMethod": "Net Banking", "paymentDetails": { "accountNumber": "123456789012", "bankIfsc": "HDFC0001234" }`

→ Copy `data.orders[0].id` → **`{{orderId}}`**.

### 7.14–7.16 Orders, Details, Invoice & Cancel (`Bearer {{customerToken}}`)
1. **List Orders:** `GET {{baseUrl}}/customer/orders?type=active` *(or `past`, `&q=ORD`)*
2. **Order Details:** `GET {{baseUrl}}/customer/orders/{{orderId}}` → copy `data.order.order_items[0].id` → **`{{orderItemId}}`**.
3. **Download Invoice:** `GET {{baseUrl}}/customer/orders/{{orderId}}/invoice`
4. **Cancel Order** *(test on a fresh `placed` or `accepted` order before dispatch)*:
   `POST {{baseUrl}}/customer/orders/<cancellable_order_id>/cancel`
```json
{
  "reason": "Ordered wrong item"
}
```

### 7.17 Rate Purchased Product (`POST /api/customer/ratings`)
*(Requires order status to be `delivered` first — complete Module 6 Step 6.5 first!)*
- **Method & URL:** `POST {{baseUrl}}/customer/ratings`
- **Auth:** `Bearer {{customerToken}}`
- **Body:**
```json
{
  "orderId": "{{orderId}}",
  "masterProductId": "{{masterProductId}}",
  "rating": 5,
  "comment": "Super fresh and fast delivery!"
}
```

### 7.18 Request Return or Replacement (`POST /api/customer/orders/:orderId/returns`)
*(Requires order status to be `delivered`!)*
- **Method & URL:** `POST {{baseUrl}}/customer/orders/{{orderId}}/returns`
- **Auth:** `Bearer {{customerToken}}`
- **Body:**
```json
{
  "orderItemId": "{{orderItemId}}",
  "requestType": "return",
  "reason": "Damaged packaging",
  "note": "Box arrived torn"
}
```
→ Copy `data.ticket.id` → **`{{returnId}}`**, then run Shopkeeper **5.8** (`receive`).

---

## Module 8: File & Image Uploads (`2` APIs — Any Logged-In User)

### 8.1 Upload Image or PDF (`POST /api/uploads`)
- **Method & URL:** `POST {{baseUrl}}/uploads`
- **Auth:** `Bearer {{customerToken}}`
- **Body:**
```json
{
  "folder": "products",
  "fileName": "apple-sample.png",
  "contentType": "image/png",
  "base64Data": "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+ip1sAAAAASUVORK5CYII="
}
```
→ Copy `data.file.publicUrl` to use in product/KYC forms, and copy `data.file.path` → **`{{uploadPath}}`**.

### 8.2 Delete Uploaded File (`DELETE /api/uploads`)
- **Method & URL:** `DELETE {{baseUrl}}/uploads`
- **Auth:** `Bearer {{customerToken}}`
- **Body:**
```json
{
  "path": "{{uploadPath}}"
}
```
