import React from "react";
import Link from "next/link";
import { ArrowRight, ShieldCheck, Zap, Truck, Headphones } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { cachedQuery } from "@/lib/cache";
import { ProductCard, ProductCardData } from "@/components/shared/ProductCard";
import { FlashCountdown } from "@/components/storefront/FlashCountdown";
import { formatDate } from "@/lib/utils";

export const dynamic = "force-dynamic";

function mapProductToCard(p: {
  id: string;
  title: string;
  slug: string;
  warrantyPeriod: string;
  basePrice: number;
  compareAtPrice: number | null;
  images: string[];
  brand: { name: string } | null;
  category: { name: string };
  variants: Array<{ id: string; name: string; sku: string; price: number; stock: number; image: string | null }>;
  flashSaleItems?: Array<{ flashPrice: number }>;
}): ProductCardData {
  return {
    id: p.id,
    title: p.title,
    slug: p.slug,
    brandName: p.brand?.name ?? null,
    categoryName: p.category.name,
    warrantyPeriod: p.warrantyPeriod,
    basePrice: p.basePrice,
    compareAtPrice: p.compareAtPrice,
    flashPrice: p.flashSaleItems?.[0]?.flashPrice ?? null,
    image: p.images[0] || null,
    totalStock: p.variants.reduce((s, v) => s + v.stock, 0),
    defaultVariant: p.variants[0] || null,
  };
}

export default async function StorefrontHomePage() {
  const { categories, activeFlash, featuredProducts, latestProducts, latestPosts } =
    await cachedQuery("storefront:home", 30_000, async () => {
      const now = new Date();
      const cardSelect = {
        id: true,
        title: true,
        slug: true,
        warrantyPeriod: true,
        basePrice: true,
        compareAtPrice: true,
        images: true,
        brand: { select: { name: true } },
        category: { select: { name: true } },
        variants: {
          where: { isActive: true },
          orderBy: { price: "asc" as const },
          select: { id: true, name: true, sku: true, price: true, stock: true, image: true },
        },
        flashSaleItems: {
          where: { flashSale: { isActive: true, startAt: { lte: now }, endAt: { gte: now } } },
          select: { flashPrice: true },
        },
      };

      const [categories, activeFlash, featuredProducts, latestProducts, latestPosts] =
        await Promise.all([
          prisma.category.findMany({
            where: { isActive: true, parentId: null },
            orderBy: { sortOrder: "asc" },
            take: 6,
            select: {
              id: true,
              name: true,
              slug: true,
              image: true,
              _count: { select: { products: true } },
            },
          }),
          prisma.flashSale.findFirst({
            where: { isActive: true, startAt: { lte: now }, endAt: { gte: now } },
            select: {
              id: true,
              title: true,
              description: true,
              endAt: true,
              items: {
                take: 4,
                select: {
                  id: true,
                  flashPrice: true,
                  product: { select: cardSelect },
                },
              },
            },
          }),
          prisma.product.findMany({
            where: { isActive: true, featured: true },
            orderBy: { createdAt: "desc" },
            take: 4,
            select: cardSelect,
          }),
          prisma.product.findMany({
            where: { isActive: true },
            orderBy: { createdAt: "desc" },
            take: 8,
            select: cardSelect,
          }),
          prisma.blogPost.findMany({
            where: { isPublished: true },
            orderBy: { publishedAt: "desc" },
            take: 3,
            select: {
              id: true,
              title: true,
              slug: true,
              category: true,
              coverImage: true,
              excerpt: true,
              publishedAt: true,
              createdAt: true,
            },
          }),
        ]);

      return { categories, activeFlash, featuredProducts, latestProducts, latestPosts };
    });

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 space-y-14">
      {/* Architectural Hero Showcase */}
      <section className="overflow-hidden rounded-lg border border-border bg-surface">
        <div className="grid grid-cols-1 lg:grid-cols-12">
          <div className="flex flex-col justify-center p-6 sm:p-10 lg:col-span-7 space-y-5">
            <div className="inline-flex w-fit items-center gap-2 rounded-sm border border-border-strong bg-subtle px-2.5 py-1 font-mono text-[11px] uppercase tracking-wider text-secondary">
              <Zap className="h-3.5 w-3.5 text-accent-secondary" />
              GaN PD 3.1 • Certified Power Hardware
            </div>
            <h1 className="text-3xl font-bold tracking-tight text-primary sm:text-4xl lg:text-5xl leading-[1.1]">
              Precision power delivery for modern mobile hardware.
            </h1>
            <p className="max-w-xl text-sm leading-relaxed text-secondary">
              Authentic GaN wall chargers, 140W laptop power banks, E-Marker braided USB-C cables,
              and ANC wireless audio — every unit serial-verified with official replacement warranty.
            </p>
            <div className="flex flex-wrap items-center gap-3 pt-1">
              <Link
                href="/products"
                className="inline-flex h-10 items-center gap-2 rounded-md bg-accent px-5 text-sm font-medium text-accent-foreground hover:bg-accent-hover transition-colors"
              >
                Explore Hardware
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                href="/flash-sale"
                className="inline-flex h-10 items-center gap-2 rounded-md border border-border-strong bg-surface px-5 text-sm font-medium text-primary hover:bg-subtle transition-colors"
              >
                View Flash Sale
              </Link>
              <Link
                href="/track-order"
                className="inline-flex h-10 items-center px-3 text-xs font-medium text-secondary hover:text-primary"
              >
                Track Existing Order
              </Link>
            </div>
          </div>

          <div className="border-t border-border bg-subtle/40 p-6 lg:col-span-5 lg:border-l lg:border-t-0 flex flex-col justify-between gap-4">
            <div className="grid grid-cols-2 gap-3">
              {[
                { spec: "140W", label: "Max USB-C PD 3.1 Output" },
                { spec: "100%", label: "Factory Sealed Authenticity" },
                { spec: "18 Mo", label: "Official Replacement Cover" },
                { spec: "24 Hr", label: "Dhaka Express Dispatch" },
              ].map((m) => (
                <div key={m.label} className="rounded-md border border-border bg-surface p-3.5">
                  <div className="font-mono text-xl font-bold text-primary tabular-nums">{m.spec}</div>
                  <div className="mt-1 text-[11px] text-muted">{m.label}</div>
                </div>
              ))}
            </div>
            <div className="rounded-md border border-border bg-surface p-4 flex items-center justify-between">
              <div>
                <div className="font-mono text-[10px] uppercase tracking-wider text-muted">
                  Featured Flagship
                </div>
                <div className="text-sm font-semibold text-primary">
                  Anker 737 PowerCore 24K 140W
                </div>
              </div>
              <Link
                href="/products/anker-737-powercore-24k-140w"
                className="rounded-md border border-border-strong px-3 py-1.5 text-xs font-medium text-primary hover:bg-subtle"
              >
                Inspect
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Featured Categories */}
      <section className="space-y-4">
        <div className="flex items-end justify-between">
          <div>
            <h2 className="text-lg font-semibold tracking-tight text-primary">Shop by Category</h2>
            <p className="text-xs text-muted">Engineered accessories organized by hardware class</p>
          </div>
          <Link href="/categories" className="text-xs font-medium text-secondary hover:text-primary inline-flex items-center gap-1">
            All categories <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
          {categories.map((cat) => (
            <Link
              key={cat.id}
              href={`/categories/${cat.slug}`}
              className="group rounded-lg border border-border bg-surface p-3.5 transition-colors hover:border-border-strong"
            >
              <div className="aspect-[4/3] overflow-hidden rounded-sm bg-subtle mb-2.5">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={cat.image || `/api/placeholder?title=${encodeURIComponent(cat.name)}`}
                  alt={cat.name}
                  className="h-full w-full object-cover group-hover:scale-[1.03] transition-transform"
                />
              </div>
              <div className="text-xs font-semibold text-primary truncate">{cat.name}</div>
              <div className="font-mono text-[10px] text-muted tabular-nums">
                {cat._count.products} items
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* Live Flash Sale Strip */}
      {activeFlash && activeFlash.items.length > 0 && (
        <section className="rounded-lg border border-border-strong bg-surface p-5 space-y-5">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between border-b border-border pb-4">
            <div>
              <div className="flex items-center gap-2">
                <Zap className="h-4 w-4 text-accent-secondary" />
                <h2 className="text-lg font-semibold text-primary">{activeFlash.title}</h2>
              </div>
              {activeFlash.description && (
                <p className="mt-0.5 text-xs text-muted">{activeFlash.description}</p>
              )}
            </div>
            <div className="flex items-center gap-3">
              <span className="text-xs font-medium text-muted">Ends in:</span>
              <FlashCountdown endAt={activeFlash.endAt.toISOString()} />
              <Link
                href="/flash-sale"
                className="text-xs font-semibold text-primary hover:underline ml-1"
              >
                View All
              </Link>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {activeFlash.items.map((fi) => (
              <ProductCard
                key={fi.id}
                product={mapProductToCard({
                  ...fi.product,
                  flashSaleItems: [{ flashPrice: fi.flashPrice }],
                })}
              />
            ))}
          </div>
        </section>
      )}

      {/* Featured / Trending Hardware */}
      <section className="space-y-4">
        <div className="flex items-end justify-between">
          <div>
            <h2 className="text-lg font-semibold tracking-tight text-primary">Trending Hardware</h2>
            <p className="text-xs text-muted">Most requested GaN chargers, cables, and portable power</p>
          </div>
          <Link href="/products" className="text-xs font-medium text-secondary hover:text-primary inline-flex items-center gap-1">
            Browse catalog <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {featuredProducts.map((p) => (
            <ProductCard key={p.id} product={mapProductToCard(p)} />
          ))}
        </div>
      </section>

      {/* New Arrivals */}
      <section className="space-y-4">
        <div className="flex items-end justify-between">
          <div>
            <h2 className="text-lg font-semibold tracking-tight text-primary">Complete Hardware Lineup</h2>
            <p className="text-xs text-muted">Latest arrivals ready for same-day or nationwide dispatch</p>
          </div>
        </div>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {latestProducts.map((p) => (
            <ProductCard key={p.id} product={mapProductToCard(p)} />
          ))}
        </div>
      </section>

      {/* Authenticity & Warranty Bar */}
      <section className="grid grid-cols-1 gap-3 sm:grid-cols-3 rounded-lg border border-border bg-surface p-5">
        <div className="flex items-start gap-3">
          <ShieldCheck className="h-5 w-5 text-primary shrink-0 mt-0.5" />
          <div>
            <h3 className="text-xs font-semibold text-primary">Verified Official Warranty</h3>
            <p className="mt-0.5 text-xs text-muted">
              Every serial number is tracked against your invoice for fast replacement support.
            </p>
          </div>
        </div>
        <div className="flex items-start gap-3">
          <Truck className="h-5 w-5 text-primary shrink-0 mt-0.5" />
          <div>
            <h3 className="text-xs font-semibold text-primary">Express Nationwide Courier</h3>
            <p className="mt-0.5 text-xs text-muted">
              Same-day Dhaka metro delivery and 2-4 day tracked nationwide shipping.
            </p>
          </div>
        </div>
        <div className="flex items-start gap-3">
          <Headphones className="h-5 w-5 text-primary shrink-0 mt-0.5" />
          <div>
            <h3 className="text-xs font-semibold text-primary">Technical Spec Assistance</h3>
            <p className="mt-0.5 text-xs text-muted">
              Verified USB-C PD, PPS, and Qi2 compatibility guidance before you buy.
            </p>
          </div>
        </div>
      </section>

      {/* Latest Editorial Guides */}
      {latestPosts.length > 0 && (
        <section className="space-y-4">
          <div className="flex items-end justify-between">
            <div>
              <h2 className="text-lg font-semibold tracking-tight text-primary">Engineering Guides & Blog</h2>
              <p className="text-xs text-muted">Technical deep-dives on charging protocols and hardware safety</p>
            </div>
            <Link href="/blog" className="text-xs font-medium text-secondary hover:text-primary inline-flex items-center gap-1">
              Read all <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            {latestPosts.map((post) => (
              <Link
                key={post.id}
                href={`/blog/${post.slug}`}
                className="group flex flex-col overflow-hidden rounded-lg border border-border bg-surface hover:border-border-strong transition-colors"
              >
                <div className="aspect-[16/9] bg-subtle overflow-hidden">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={post.coverImage || `/api/placeholder?title=${encodeURIComponent(post.title)}`}
                    alt={post.title}
                    className="h-full w-full object-cover group-hover:scale-[1.02] transition-transform"
                  />
                </div>
                <div className="p-4 flex-1 flex flex-col">
                  <div className="flex items-center justify-between text-[10px] font-mono uppercase text-muted">
                    <span>{post.category}</span>
                    <span>{formatDate(post.publishedAt || post.createdAt)}</span>
                  </div>
                  <h3 className="mt-1.5 text-sm font-semibold text-primary line-clamp-2 group-hover:underline">
                    {post.title}
                  </h3>
                  <p className="mt-1.5 text-xs text-secondary line-clamp-2">{post.excerpt}</p>
                </div>
              </Link>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
