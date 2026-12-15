# VoltGear — Database Schema Specification

Managed via **Prisma ORM** (`prisma/schema.prisma`) targeting **PostgreSQL 16+ / Neon Serverless**.

## Core Domain Models (21 Tables)

### 1. Access Control & Auditing
- **`Role`**: Custom and system RBAC roles (`Super Admin`, `Store Manager`, `POS Cashier`, `Content Editor`).
- **`Permission`**: Granular `[roleId, module]` matrix (`canRead`, `canCreate`, `canUpdate`, `canDelete`).
- **`User`**: Unified staff & customer identity table (`isAdmin`, `roleId`, `status`, `address`, `city`, `lastLoginAt`).
- **`AuditLog`**: Immutable chronological record storing `action` (`CREATE`, `UPDATE`, `DELETE`, `STATUS_CHANGE`, `STOCK_ADJUST`, `LOGIN`), `module`, `entityId`, `beforeJson`, `afterJson`, `ipAddress`, and `userAgent`.

### 2. Catalog & Inventory Ledger
- **`Category`**: Self-referencing parent/child taxonomy with `sortOrder`, `isActive`, and SEO metadata.
- **`Brand`**: Hardware manufacturer catalog (Anker, Baseus, Ugreen, Oraimo, Xiaomi, Apple, Samsung).
- **`Product`**: Master product record storing technical `specs` JSON array, `warrantyPeriod`, `warrantyPolicy`, `basePrice`, `compareAtPrice`, `costPrice`, `taxRate`, and `images[]`.
- **`ProductVariant`**: SKU-level purchasable unit (`color`, `connectorType`, `capacity`, unique `sku`, unique `barcode`, `price`, `stock`, `lowStockThreshold`).
- **`StockLedger`**: Append-only inventory movement journal (`STOCK_IN`, `STOCK_OUT`, `ADJUSTMENT`, `RETURN`) recording `previousStock`, `quantityChange`, `newStock`, `reason`, `referenceId`, and `actorName`.

### 3. Commerce, Promotions & Fulfillment
- **`FlashSale`** & **`FlashSaleItem`**: Timed campaigns (`startAt`, `endAt`) with per-product `flashPrice`, `stockCap`, and `soldCount`.
- **`Coupon`**: Promotional codes (`PERCENTAGE` | `FIXED`) with `minSpend`, `maxDiscount`, `usageLimit`, `perUserLimit`, and `usedCount`.
- **`Order`**: Unified Storefront (`STOREFRONT`) & Counter (`POS`) orders with fulfillment status (`PENDING` → `CONFIRMED` → `PROCESSING` → `SHIPPED` → `DELIVERED` / `CANCELLED` / `RETURNED`), payment method (`COD`, `SSLCOMMERZ`, `CASH`, `CARD`, `MFS`), payment status, courier, and tracking code.
- **`OrderItem`**: Immutable snapshot of purchased SKU, title, unit price, discount, and quantity.
- **`OrderStatusHistory`**: Timestamped fulfillment audit trail per order.

### 4. Content, Reviews & Configuration
- **`Review`**: Product ratings (1–5), moderation status (`PENDING`, `APPROVED`, `HIDDEN`), and official `adminReply`.
- **`BlogPost`**: Technical guides and editorial content with tags, slug, and publish state.
- **`SiteSetting`**: Keyed JSON configuration store (`branding`, `theme`, `payments`, `auth`, `contacts`, `marketing`, `email`, `sms`, `cloudinary`).
- **`ShippingMethod`**, **`SocialLink`**, **`NotificationTemplate`**: Dedicated CRUD tables for delivery zones, footer social links, and Email/SMS notification templates.

## Maintenance Commands

```bash
# Push schema changes to PostgreSQL
npx prisma db push

# Regenerate Prisma Client
npx prisma generate

# Run idempotent initial seed
npx prisma db seed
```
