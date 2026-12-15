# VoltGear — REST API Reference

All API handlers reside under `src/app/api/`, validate inputs with **Zod**, return structured JSON `{ error: string }` on failures, and enforce RBAC + Audit Logging on all administrative mutations.

---

## 1. Authentication (`/api/auth/*`)

| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/auth/login` | Public | Authenticates email + password, sets `voltgear_token` HTTP-only cookie, logs admin `LOGIN` audit entry. |
| `POST` | `/api/auth/register` | Public | Creates customer account (respects `auth.allowRegistration` and `minPasswordLength`). |
| `POST` | `/api/auth/logout` | Public | Clears `voltgear_token` cookie. |
| `GET` | `/api/auth/me` | Authenticated | Returns current user profile, role, and permissions (or `{ user: null }`). |

---

## 2. Public Storefront & Customer Account

| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/settings/public` | Public | Returns branding, currency, theme config, contacts, social links, active shipping methods, and payment flags. |
| `GET` | `/api/storefront/products` | Public | Backend-driven catalog query. Params: `q`, `category`, `brand`, `connector`, `minPrice`, `maxPrice`, `inStock`, `flash`, `sort` (`newest`, `price_asc`, `price_desc`, `name_asc`, `top_rated`), `page`, `limit`, `facets=true`. |
| `POST` | `/api/coupons/validate` | Public | Validates `{ code, subtotal }` against active dates, minimum spend, usage limits, and max discount cap. |
| `POST` | `/api/storefront/reviews` | Public | Open review submission (`productId`, `reviewerName`, `rating` 1-5, `title`, `comment`). |
| `POST` | `/api/storefront/orders` | Public / Guest | Atomic guest or logged-in checkout with stock deduction, shipping calculation, and coupon application. |
| `GET` | `/api/storefront/orders/track` | Public | Order lookup by `orderNumber` + `phone` returning items, payment status, courier info, and milestone history. |
| `GET` | `/api/storefront/account/orders` | Customer | Returns order history linked to the logged-in user's ID or email. |
| `PATCH` | `/api/storefront/account/profile` | Customer | Updates customer name, phone, address, city, avatar, and optional password change. |
| `GET` | `/api/placeholder` | Public | Generates clean SVG fallback hardware cards when needed. |

---

## 3. Media Processing & Cloudinary Upload

| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/upload/cloudinary` | Admin (or Customer for `avatar`) | Accepts `multipart/form-data` (`file`, `preset`, `folder`). Resizes and compresses image to WebP via `sharp` on the server, uploads via signed Cloudinary API, and returns `{ url, publicId, width, height, format, originalBytes, processedBytes, savedPercent }`. |

---

## 4. Admin ERP & POS Endpoints (`/api/admin/*`)

Every route below requires an active admin JWT and the corresponding RBAC module permission. All `POST`, `PATCH`, `PUT`, and `DELETE` calls write immutable `AuditLog` entries.

| Module | Endpoints | Methods |
| :--- | :--- | :--- |
| **Dashboard** | `/api/admin/dashboard` | `GET` (KPIs, 14-day revenue chart, low-stock SKUs, recent orders, top sellers) |
| **POS Terminal** | `/api/admin/pos` | `GET` (catalog + customers), `POST` (atomic counter checkout) |
| **Orders** | `/api/admin/orders`, `/api/admin/orders/[id]` | `GET`, `PATCH` (status, payment, courier, tracking, items), `DELETE` |
| **Products** | `/api/admin/products`, `/api/admin/products/[id]` | `GET`, `POST`, `PATCH`, `DELETE` |
| **Stock Ledger** | `/api/admin/stock` | `GET` (ledger history), `POST` (`STOCK_IN`, `STOCK_OUT`, `ADJUSTMENT`, `RETURN`) |
| **Categories** | `/api/admin/categories`, `/api/admin/categories/[id]` | `GET`, `POST`, `PATCH`, `DELETE` |
| **Flash Sales** | `/api/admin/flash-sales`, `/api/admin/flash-sales/[id]` | `GET`, `POST`, `PATCH`, `DELETE` |
| **Coupons** | `/api/admin/coupons`, `/api/admin/coupons/[id]` | `GET`, `POST`, `PATCH`, `DELETE` |
| **Blog** | `/api/admin/blog`, `/api/admin/blog/[id]` | `GET`, `POST`, `PATCH`, `DELETE` |
| **Reviews** | `/api/admin/reviews` | `GET`, `PATCH` (approve/hide/reply), `DELETE` |
| **Users** | `/api/admin/users`, `/api/admin/users/[id]` | `GET` (+ user order history), `POST`, `PATCH`, `DELETE` |
| **Audit Logs** | `/api/admin/audit-logs` | `GET` (filterable by `action`, `module`) |
| **Profile** | `/api/admin/profile` | `PATCH` (own admin profile & password) |
| **Site Settings** | `/api/admin/settings` | `GET`, `PUT` (groups: `branding`, `theme`, `payments`, `auth`, `contacts`, `marketing`, `email`, `sms`, `cloudinary`), `POST` (`TEST_EMAIL`, `TEST_SMS`) |
| **Settings CRUD** | `/api/admin/settings/{shipping,social,roles,templates}` | `POST`, `PATCH`, `DELETE` |
