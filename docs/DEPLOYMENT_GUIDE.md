# VoltGear — Production Deployment & Operations Guide

## 1. Prerequisites
- **Node.js**: 20.x or 22.x+
- **Database**: PostgreSQL 16+ (Neon Serverless recommended with `?sslmode=require`)
- **Media Storage**: Cloudinary account (Cloud Name, API Key, API Secret)
- **Hosting**: Vercel (App Router + Node.js runtime for `sharp` image processing)

---

## 2. Required Environment Variables

Configure these in `.env` (locally) or **Vercel Project → Settings → Environment Variables**:

| Variable | Required | Description |
| :--- | :--- | :--- |
| `DATABASE_URL` | Yes | PostgreSQL connection string (Neon pooler URL supported). |
| `JWT_SECRET` | Yes | Minimum 32-character random secret for HS256 JWT signing. |
| `NEXT_PUBLIC_APP_URL` | Yes | Canonical public URL (e.g., `https://voltgear-commerce-erp.vercel.app`). |
| `CLOUDINARY_CLOUD_NAME` | Optional* | Cloudinary cloud name (*can also be set via Admin → Settings → Cloudinary Media*). |
| `CLOUDINARY_API_KEY` | Optional* | Cloudinary API key. |
| `CLOUDINARY_API_SECRET` | Optional* | Cloudinary API secret. |
| `CLOUDINARY_UPLOAD_FOLDER` | Optional | Default upload folder (default: `voltgear`). |

---

## 3. Deploying to Vercel

### Option A: Vercel CLI
```bash
npm i -g vercel
vercel login
vercel link
vercel env add DATABASE_URL production
vercel env add JWT_SECRET production
vercel --prod
```

### Option B: GitHub Integration
1. Import `siyam-io/voltgear-commerce-erp` in the Vercel Dashboard.
2. Framework Preset: **Next.js** (auto-detected).
3. Build Command: `prisma generate && next build` (or default `npm run build` with `postinstall`).
4. Add environment variables from Section 2 and click **Deploy**.

---

## 4. Post-Deployment Verification Checklist
- [ ] Storefront `/` loads with studio photography and active theme (`200 OK`).
- [ ] `/products` dynamically loads categories, brands, sorting, and pagination from PostgreSQL.
- [ ] Guest Checkout (`/checkout`) places an order and `/track-order` resolves it by Order # + Phone.
- [ ] Admin sign-in (`/login` → `/admin`) redirects cleanly; unauthenticated `/admin` redirects to `/login`.
- [ ] Change default `admin@voltgear.com` password immediately in `/admin/profile`.
- [ ] Configure Cloudinary credentials in `/admin/settings` → **Cloudinary Media** and test Drag & Drop upload.
- [ ] Verify `/admin/audit-logs` captures new mutations with Before/After JSON diffs.
