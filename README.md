# VoltGear — Mobile Accessories & Electrical Gadgets E-Commerce, POS & ERP

Production-grade full-stack **E-Commerce Storefront + Point-of-Sale (POS) + ERP** platform engineered for mobile power, GaN chargers, power banks, audio hardware, and electrical accessories.

---

## Live Production Links

| Environment | URL |
| :--- | :--- |
| **Live Storefront (Vercel)** | https://voltgear-commerce-erp.vercel.app |
| **Admin ERP Console** | https://voltgear-commerce-erp.vercel.app/admin |
| **POS Counter Terminal** | https://voltgear-commerce-erp.vercel.app/admin/pos |
| **Theme Studio** | https://voltgear-commerce-erp.vercel.app/admin/themes |
| **Public Order Tracker** | https://voltgear-commerce-erp.vercel.app/track-order |
| **GitHub Repository** | https://github.com/siyam-io/voltgear-commerce-erp |

---

## Technology Stack

- **Framework**: Next.js 15 (App Router, React 19, TypeScript strict mode)
- **Database & ORM**: PostgreSQL (Neon Serverless) + Prisma ORM (21 normalized models)
- **Styling & Design System**: Tailwind CSS mapped to semantic CSS custom properties (`src/styles/tokens.css`) + 5-Theme Multi-Layout Engine (`src/lib/themes.ts`)
- **Authentication & Security**: Custom HS256 JWT (`jose`) in HTTP-only cookies, Edge route protection (`src/middleware.ts`), granular module-level RBAC (`src/lib/rbac.ts`), immutable JSON Before/After Audit Logging
- **Media Pipeline**: Server-side `sharp` resizing & WebP compression + signed Cloudinary uploads via Drag & Drop (`src/components/ui/FileUpload.tsx`)

---

## Key Capabilities

### Public Storefront (`/*`)
- **5 Multi-Layout Designer Themes** controlled live from Admin Theme Studio (**Stormy Morning**, **Blue Eclipse**, **Lush Forest**, **Chocolate Truffle**, **Chili Editorial**) — each transforming Navbar, Hero, Product Cards, Radius, Typography, and Light/Dark palettes.
- **100% Backend-Driven Catalog**: PostgreSQL-powered search, dynamic category/brand/connector facets, price filtering, sorting, and pagination (`/products`, `/categories/[slug]`).
- **Responsive 2-Column Mobile Product Grids** across Homepage, Catalog, Categories, Flash Sale, and Related Products.
- **Interactive Product Details (`/products/[slug]`)**: Variant pills (Color, Connector, Capacity) updating live price, SKU, and exact stock, structured technical specifications, warranty coverage, and an open **Write a Review** form.
- **Guest & Customer Checkout (`/checkout`)**: Atomic stock reservation, shipping zones, coupon validation (`VOLT10`, `FLAT250`), COD / SSLCommerz / MFS, and public **Track Order** (`/track-order`) by Order # + Phone.
- **Customer Account (`/account`)**: Login/Register, dynamic navbar session menu, profile & avatar editing, password updates, and complete order history.

### Admin ERP & POS Console (`/admin/*`)
- **Operations Dashboard (`/admin`)**: Today's revenue, net orders, 14-day Recharts trend, recent orders, low-stock quick restock modal, and top-selling hardware.
- **POS Terminal (`/admin/pos`)**: Instant search/barcode scan, category/brand filters, live variant stock picker, walk-in or registered customer selection, item/cart discounts, coupon application, and printable **80mm Thermal Receipt & A4 Invoice**.
- **Inventory & Stock Ledger (`/admin/products`)**: Full product & variant matrix CRUD, specs editor, warranty policies, and append-only `StockLedger` (`STOCK_IN`, `STOCK_OUT`, `ADJUSTMENT`, `RETURN`).
- **Full Commerce & CMS CRUD**: Orders lifecycle + courier tracking, Categories hierarchy, Flash Sales with stock caps, Coupons, Editorial Blog, Reviews moderation & official replies, Users + Order History drawer.
- **Immutable Audit Logs (`/admin/audit-logs`)**: Records `CREATE`, `UPDATE`, `DELETE`, `STATUS_CHANGE`, `STOCK_ADJUST`, and `LOGIN` with interactive Before/After JSON Diff inspection.
- **11-Module Site Settings (`/admin/settings`)**: Branding & live Currency manager (`BDT ৳` default), Shipping Zones CRUD, Payments (COD/SSLCommerz/MFS), Auth rules, Contacts, Social Links CRUD, RBAC Permission Matrix CRUD, Marketing & Pixels, SMTP + Email Templates CRUD, SMS Gateway + Templates CRUD, and Cloudinary Media config.

---

## Technical Documentation

Detailed handover documentation is maintained in the [`docs/`](./docs) directory:

1. **[System Architecture & Engineering Spec](./docs/ARCHITECTURE.md)** — Component topology, caching strategy, RBAC model, atomic transaction flow, and `sharp` + Cloudinary pipeline.
2. **[REST API Reference](./docs/API_REFERENCE.md)** — Complete endpoint catalog for Storefront, Auth, Customer Account, Media Upload, and Admin ERP/POS.
3. **[Database Schema Specification](./docs/DATABASE_SCHEMA.md)** — Overview of all 21 Prisma models, relations, and maintenance commands.
4. **[Production Deployment Guide](./docs/DEPLOYMENT_GUIDE.md)** — Vercel deployment steps, environment variables, and post-launch verification checklist.

---

## Local Development Quick Start

```bash
# 1. Install dependencies
npm install

# 2. Configure environment variables
cp .env.example .env
# Edit .env with your PostgreSQL DATABASE_URL and JWT_SECRET

# 3. Push schema & seed database
npx prisma generate
npx prisma db push
npx prisma db seed

# 4. Run locally
npm run dev
```

### Seeded Accounts (Development / Demo)

| Role | Email | Password |
| :--- | :--- | :--- |
| **Super Admin** | `admin@voltgear.com` | `Admin@12345` |
| **Store Manager** | `manager@voltgear.com` | `Staff@12345` |
| **POS Cashier** | `cashier@voltgear.com` | `Staff@12345` |
| **Sample Customer** | `rafiq@example.com` | `Customer@123` |

> **Security Note**: Rotate default admin passwords immediately in `/admin/profile` after deploying to production.
