# VoltGear — System Architecture & Engineering Specification

## 1. High-Level Architecture

VoltGear is a full-stack **Mobile Accessories & Electrical Gadgets E-Commerce + POS + ERP** platform built on the **Next.js App Router** (React 19, TypeScript strict mode), backed by **PostgreSQL** (Neon serverless) via **Prisma ORM**, with **server-side image optimization (`sharp`) + Cloudinary storage** and a **multi-theme Design Token Engine**.

```text
┌──────────────────────────────────────────────────────────────────────┐
│                         Client Layer (Browser)                       │
│  ┌──────────────────────────────┐  ┌──────────────────────────────┐  │
│  │  Public Storefront (/*)      │  │  Admin & POS Console (/admin)│  │
│  │  - 5 Multi-Layout Themes     │  │  - Real-time KPI Dashboard   │  │
│  │  - Backend Search/Sort/Page  │  │  - Barcode/SKU POS Terminal  │  │
│  │  - Cart Drawer & Guest Flow  │  │  - Full ERP CRUD + Audit Diff│  │
│  └──────────────┬───────────────┘  └──────────────┬───────────────┘  │
└─────────────────┼─────────────────────────────────┼──────────────────┘
                  │ HTTPS / HTTP-Only JWT Cookie    │
┌─────────────────▼─────────────────────────────────▼──────────────────┐
│                 Next.js Edge Middleware & App Router                 │
│  - Edge JWT Guard (/admin/*)         - Server Components (SSR)       │
│  - In-Memory TTL Query Cache         - RESTful API Handlers + Zod    │
│  - RBAC Permission Enforcer          - Immutable Audit Logger        │
└─────────────────┬─────────────────────────────────┬──────────────────┘
                  │                                 │
┌─────────────────▼──────────────┐  ┌───────────────▼──────────────────┐
│  PostgreSQL (Neon Serverless)  │  │  Media & External Gateways       │
│  - 21 Normalized Prisma Models │  │  - Sharp WebP Resizer/Compressor │
│  - Atomic Stock & Order Tx     │  │  - Signed Cloudinary Upload API  │
│  - AuditLog Before/After JSON  │  │  - SSLCommerz / SMTP / SMS Hooks │
└────────────────────────────────┘  └──────────────────────────────────┘
```

---

## 2. Project Directory Structure

```text
src/
├── app/
│   ├── (storefront)/            # Public e-commerce routes & storefront layout
│   │   ├── page.tsx             # Home (Theme-aware Hero, Categories, Flash Drop, Grid)
│   │   ├── products/            # Backend-filtered catalog + Product Detail [slug]
│   │   ├── categories/          # Directory + Category-scoped catalog [slug]
│   │   ├── flash-sale/          # Timed campaigns with live countdown & stock caps
│   │   ├── blog/                # Technical guides listing + article view [slug]
│   │   ├── checkout/            # Guest & authenticated checkout + SSLCommerz/COD/MFS
│   │   ├── order-success/       # Order confirmation receipt [orderNumber]
│   │   ├── track-order/         # Public Order # + Phone milestone tracker
│   │   └── login|register|account/ # Customer auth, profile edit & order history
│   ├── (admin)/admin/           # Protected Admin ERP & POS Console
│   │   ├── page.tsx             # Operations Dashboard (KPIs, 14-day chart, low-stock)
│   │   ├── pos/                 # POS Terminal (barcode/SKU, 80mm thermal & A4 print)
│   │   ├── orders/              # Order lifecycle, courier tracking, line-item edits
│   │   ├── products/            # Product CRUD, VariantMatrixEditor, Stock Ledger
│   │   ├── categories/          # Hierarchical categories CRUD
│   │   ├── flash-sales/         # Campaign builder with product caps
│   │   ├── coupons/             # Percentage & fixed voucher rules
│   │   ├── blog/                # Editorial CMS with RichTextEditor
│   │   ├── reviews/             # Review moderation & official replies
│   │   ├── users/               # Staff/Customer CRUD + Order History drawer
│   │   ├── audit-logs/          # Chronological audit table + JSON Before/After Diff
│   │   ├── themes/              # Storefront Theme Studio (5 full-layout themes)
│   │   ├── profile/             # Admin profile & password management
│   │   └── settings/            # 11 persisted configuration modules
│   └── api/                     # RESTful JSON endpoints (Zod + RBAC + Audit)
├── components/
│   ├── ui/                      # 19 reusable primitives (Button, DataTable, Modal, FileUpload...)
│   ├── shared/                  # Domain modules (SiteProvider, BrandLogo, ProductCard, VariantMatrix...)
│   ├── storefront/              # StorefrontShell, HomeHero, ProductDetailClient, FlashCountdown
│   └── admin/                   # AdminShell (RBAC-filtered navigation)
├── lib/                         # Prisma client, JWT auth, RBAC, audit, cache, themes, sharp processor
├── services/                    # Atomic inventory & order transaction services
└── styles/                      # Semantic CSS custom properties (tokens.css)
```

---

## 3. Core Engineering Systems

### 3.1 Authentication & Granular RBAC
- **Session Transport**: HS256-signed JWTs (`jose`) stored in `HttpOnly`, `SameSite=Lax` cookies (`voltgear_token`).
- **Edge Protection**: `src/middleware.ts` verifies admin tokens at the Edge before serving any `/admin/*` route.
- **Module-Level Permissions**: Every admin API handler invokes `requirePermission(module, action)` (`read`, `create`, `update`, `delete`) across 12 modules. `Super Admin` bypasses restrictions; `Store Manager`, `POS Cashier`, and `Content Editor` receive scoped UI menus and API guards.

### 3.2 Atomic Inventory & Order Engine (`src/services/`)
- `createOrderAtomic()` runs inside a single PostgreSQL interactive transaction (`maxWait: 10000`, `timeout: 30000` tuned for remote Neon latency).
- Parallelizes variant, shipping zone, and coupon lookups via `Promise.all()`.
- Verifies live stock, applies active flash-sale pricing if within stock cap, atomically decrements `ProductVariant.stock`, appends immutable `StockLedger` (`STOCK_OUT`) rows, increments `Coupon.usedCount` and `FlashSaleItem.soldCount`, and records initial `OrderStatusHistory`.

### 3.3 Server-Side Image Optimization & Cloudinary Pipeline
- Every image upload passes through `POST /api/upload/cloudinary` via the centralized Drag & Drop `FileUpload` component.
- `src/lib/image-processor.ts` uses `sharp` to auto-orient EXIF, strip metadata, resize to exact preset dimensions (`product: 1000x750`, `category: 800x600`, `banner: 1280x720`, `avatar: 400x400`, `logo: max 512x200`), and compress to WebP before executing a SHA-1 signed upload to Cloudinary.

### 3.4 Multi-Theme Storefront Engine & Caching
- 5 designer storefront themes (**Stormy Morning**, **Blue Eclipse**, **Lush Forest**, **Chocolate Truffle**, **Chili Editorial**) each define distinct **Header**, **Hero**, **Product Card**, **Border Radius**, **Typography**, and **Light/Dark palettes** scoped strictly to the Storefront while keeping Admin productive.
- `src/lib/cache.ts` caches read-heavy queries (`settings:all`, `settings:public`, `storefront:shell`, `storefront:home`, `storefront:facets`) in memory with 30s–60s TTLs and automatic invalidation on Admin mutations, bringing cached storefront navigation down to **11–26ms**.
