import React from "react";
import type { Metadata } from "next";
import Link from "next/link";
import Image from "next/image";
import { ArrowRight, ShieldCheck, Zap, Truck, Headphones } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { cachedQuery, CACHE_TAGS } from "@/lib/cache";
import { getPublicSiteConfig } from "@/lib/settings";
import { buildMetadata } from "@/lib/seo";
import { buildOrganizationSchema, buildWebSiteSchema } from "@/lib/structured-data";
import { JsonLd } from "@/components/shared/JsonLd";
import { ProductCard, ProductCardData } from "@/components/shared/ProductCard";
import { FlashCountdown } from "@/components/storefront/FlashCountdown";
import { HomeHero } from "@/components/storefront/HomeHero";
import { formatDate } from "@/lib/utils";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const config = await getPublicSiteConfig();
  return buildMetadata({
    storeName: config.branding.storeName,
    tagline: config.branding.tagline,
    description: `${config.branding.storeName} — Certified mobile accessories, GaN chargers, 140W power banks, E-Marker USB-C cables, ANC earbuds, and precision electrical gadgets with official warranty.`,
    path: "/",
  });
}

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
  variants: Array<{
    id: string;
    name: string;
    sku: string;
    price: number;
    stock: number;
    image: string | null;
  }>;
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
  const [siteConfig, homeData] = await Promise.all([
    getPublicSiteConfig(),
    cachedQuery(
      "storefront:home",
      30_000,
      async () => {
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

        return {
          categories,
          activeFlash: activeFlash
            ? { ...activeFlash, endAt: activeFlash.endAt.toISOString() }
            : null,
          featuredProducts,
          latestProducts,
          latestPosts: latestPosts.map((post) => ({
            ...post,
            publishedAt: post.publishedAt ? post.publishedAt.toISOString() : null,
            createdAt: post.createdAt.toISOString(),
          })),
        };
      },
      [CACHE_TAGS.products, CACHE_TAGS.categories, CACHE_TAGS.flashSales, CACHE_TAGS.blogs]
    ),
  ]);

  const { categories, activeFlash, featuredProducts, latestProducts, latestPosts } = homeData;

  const orgSchema = buildOrganizationSchema({
    storeName: siteConfig.branding.storeName,
    tagline: siteConfig.branding.tagline,
    logo: siteConfig.branding.lightLogo || undefined,
    phone: siteConfig.contacts.phone,
    email: siteConfig.contacts.supportEmail,
    address: siteConfig.contacts.address,
    socialUrls: siteConfig.socialLinks.map((s) => s.url),
  });
  const websiteSchema = buildWebSiteSchema({ storeName: siteConfig.branding.storeName });

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 space-y-20">
      <JsonLd data={[orgSchema, websiteSchema]} />

      {/* Dynamic Theme-Aware Hero Showcase */}
      <HomeHero />

      {/* Featured Categories */}
      <section className="space-y-4">
        <div className="flex items-end justify-between">
          <div>
            <h2 className="text-lg font-semibold tracking-tight text-primary">Shop by Category</h2>
            <p className="text-xs text-muted">Engineered accessories organized by hardware class</p>
          </div>
          <Link
            href="/categories"
            className="text-xs font-medium text-secondary hover:text-primary inline-flex items-center gap-1"
          >
            All categories <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
          {categories.map((cat) => {
            const catImg = cat.image || `/api/placeholder?title=${encodeURIComponent(cat.name)}`;
            return (
              <Link
                key={cat.id}
                href={`/categories/${cat.slug}`}
                className="group rounded-lg border border-border bg-surface p-3.5 transition-colors hover:border-border-strong"
              >
                <div className="relative aspect-[4/3] overflow-hidden rounded-sm bg-subtle mb-2.5">
                  <Image
                    src={catImg}
                    alt={`${cat.name} hardware category`}
                    fill
                    loading="lazy"
                    unoptimized={!cat.image}
                    sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 16vw"
                    className="object-cover group-hover:scale-[1.03] transition-transform"
                  />
                </div>
                <div className="text-xs font-semibold text-primary truncate">{cat.name}</div>
                <div className="font-mono text-[10px] text-muted tabular-nums">
                  {cat._count.products} items
                </div>
              </Link>
            );
          })}
        </div>
      </section>

      {/* Live Flash Sale Strip */}
      {activeFlash && activeFlash.items.length > 0 && (
        <section className="rounded-lg border border-border-strong bg-surface p-5 space-y-5">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between border-b border-border pb-4">
            <div>
              <div className="flex items-center gap-2">
                <Zap className="h-4 w-4 text-accent-secondary" aria-hidden="true" />
                <h2 className="text-lg font-semibold text-primary">{activeFlash.title}</h2>
              </div>
              {activeFlash.description && (
                <p className="mt-0.5 text-xs text-muted">{activeFlash.description}</p>
              )}
            </div>
            <div className="flex items-center gap-3">
              <span className="text-xs font-medium text-muted">Ends in:</span>
              <FlashCountdown endAt={activeFlash.endAt} />
              <Link
                href="/flash-sale"
                className="text-xs font-semibold text-primary hover:underline ml-1"
              >
                View All
              </Link>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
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
          <Link
            href="/products"
            className="text-xs font-medium text-secondary hover:text-primary inline-flex items-center gap-1"
          >
            Browse catalog <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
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
        <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
          {latestProducts.map((p) => (
            <ProductCard key={p.id} product={mapProductToCard(p)} />
          ))}
        </div>
      </section>

      {/* Authenticity & Warranty Bar */}
      <section
        aria-label="Store guarantees"
        className="grid grid-cols-1 gap-3 sm:grid-cols-3 rounded-lg border border-border bg-surface p-5"
      >
        <div className="flex items-start gap-3">
          <ShieldCheck className="h-5 w-5 text-primary shrink-0 mt-0.5" aria-hidden="true" />
          <div>
            <h3 className="text-xs font-semibold text-primary">Verified Official Warranty</h3>
            <p className="mt-0.5 text-xs text-muted">
              Every serial number is tracked against your invoice for fast replacement support.
            </p>
          </div>
        </div>
        <div className="flex items-start gap-3">
          <Truck className="h-5 w-5 text-primary shrink-0 mt-0.5" aria-hidden="true" />
          <div>
            <h3 className="text-xs font-semibold text-primary">Express Nationwide Courier</h3>
            <p className="mt-0.5 text-xs text-muted">
              Same-day Dhaka metro delivery and 2-4 day tracked nationwide shipping.
            </p>
          </div>
        </div>
        <div className="flex items-start gap-3">
          <Headphones className="h-5 w-5 text-primary shrink-0 mt-0.5" aria-hidden="true" />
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
              <h2 className="text-lg font-semibold tracking-tight text-primary">
                Engineering Guides &amp; Blog
              </h2>
              <p className="text-xs text-muted">
                Technical deep-dives on charging protocols and hardware safety
              </p>
            </div>
            <Link
              href="/blog"
              className="text-xs font-medium text-secondary hover:text-primary inline-flex items-center gap-1"
            >
              Read all <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </div>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            {latestPosts.map((post) => {
              const postImg =
                post.coverImage || `/api/placeholder?title=${encodeURIComponent(post.title)}`;
              return (
                <Link
                  key={post.id}
                  href={`/blog/${post.slug}`}
                  className="group flex flex-col overflow-hidden rounded-lg border border-border bg-surface hover:border-border-strong transition-colors"
                >
                  <div className="relative aspect-[16/9] bg-subtle overflow-hidden">
                    <Image
                      src={postImg}
                      alt={post.title}
                      fill
                      loading="lazy"
                      unoptimized={!post.coverImage}
                      sizes="(max-width: 768px) 100vw, 33vw"
                      className="object-cover group-hover:scale-[1.02] transition-transform"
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
              );
            })}
          </div>
        </section>
      )}
    </div>
  );
}
