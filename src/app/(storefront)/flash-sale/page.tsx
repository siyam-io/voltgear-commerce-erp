import React from "react";
import type { Metadata } from "next";
import { Zap } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { cachedQuery, CACHE_TAGS } from "@/lib/cache";
import { buildMetadata } from "@/lib/seo";
import { buildBreadcrumbSchema, buildItemListSchema } from "@/lib/structured-data";
import { JsonLd } from "@/components/shared/JsonLd";
import { ProductCard } from "@/components/shared/ProductCard";
import { FlashCountdown } from "@/components/storefront/FlashCountdown";
import { Breadcrumb, EmptyState } from "@/components/ui";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  return buildMetadata({
    title: "Active Flash Sales",
    description:
      "Limited-allocation mobile accessory flash drops on GaN chargers, power banks, cables, and ANC earbuds with official warranty.",
    path: "/flash-sale",
  });
}

export default async function FlashSalePage() {
  const campaigns = await cachedQuery(
    "storefront:flash-sales:active",
    30_000,
    async () => {
      const now = new Date();
      const rows = await prisma.flashSale.findMany({
        where: { isActive: true, startAt: { lte: now }, endAt: { gte: now } },
        orderBy: { endAt: "asc" },
        include: {
          items: {
            include: {
              product: {
                include: {
                  brand: { select: { name: true } },
                  category: { select: { name: true } },
                  variants: { where: { isActive: true }, orderBy: { price: "asc" } },
                },
              },
            },
          },
        },
      });
      return rows.map((c) => ({
        ...c,
        startAt: c.startAt.toISOString(),
        endAt: c.endAt.toISOString(),
        createdAt: c.createdAt.toISOString(),
        updatedAt: c.updatedAt.toISOString(),
      }));
    },
    [CACHE_TAGS.flashSales, CACHE_TAGS.products]
  );

  const breadcrumbSchema = buildBreadcrumbSchema([
    { name: "Home", url: "/" },
    { name: "Flash Sale", url: "/flash-sale" },
  ]);

  const allFlashProducts = campaigns.flatMap((c) =>
    c.items.map((fi) => ({
      name: fi.product.title,
      url: `/products/${fi.product.slug}`,
      image: fi.product.images[0] || null,
      price: fi.flashPrice,
    }))
  );

  const itemListSchema = buildItemListSchema({
    name: "Active Flash Sale Deals",
    url: "/flash-sale",
    items: allFlashProducts,
  });

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 space-y-8">
      <JsonLd data={[breadcrumbSchema, itemListSchema]} />

      <div className="space-y-1.5">
        <Breadcrumb items={[{ label: "Home", href: "/" }, { label: "Flash Sale" }]} />
        <div className="flex items-center gap-2">
          <Zap className="h-5 w-5 text-accent-secondary" aria-hidden="true" />
          <h1 className="text-2xl font-bold tracking-tight text-primary">Active Flash Sales</h1>
        </div>
        <p className="text-xs text-muted">
          Limited-allocation hardware drops with automatic countdown expiration.
        </p>
      </div>

      {campaigns.length === 0 ? (
        <EmptyState
          title="No active flash sales right now"
          description="Check back soon or browse our full hardware catalog."
        />
      ) : (
        campaigns.map((camp) => (
          <section key={camp.id} className="space-y-4">
            <div className="flex flex-col gap-3 rounded-lg border border-border-strong bg-surface p-5 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h2 className="text-lg font-semibold text-primary">{camp.title}</h2>
                {camp.description && (
                  <p className="text-xs text-muted mt-0.5">{camp.description}</p>
                )}
              </div>
              <div className="flex items-center gap-2.5">
                <span className="text-xs font-medium text-muted">Ends in:</span>
                <FlashCountdown endAt={camp.endAt} />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
              {camp.items.map((fi) => {
                const remaining = Math.max(0, fi.stockCap - fi.soldCount);
                const pct = Math.min(
                  100,
                  Math.round((fi.soldCount / Math.max(1, fi.stockCap)) * 100)
                );
                return (
                  <div key={fi.id} className="space-y-2">
                    <ProductCard
                      product={{
                        id: fi.product.id,
                        title: fi.product.title,
                        slug: fi.product.slug,
                        brandName: fi.product.brand?.name ?? null,
                        categoryName: fi.product.category.name,
                        warrantyPeriod: fi.product.warrantyPeriod,
                        basePrice: fi.product.basePrice,
                        compareAtPrice: fi.product.compareAtPrice,
                        flashPrice: fi.flashPrice,
                        image: fi.product.images[0] || null,
                        totalStock: fi.product.variants.reduce((s, v) => s + v.stock, 0),
                        defaultVariant: fi.product.variants[0] || null,
                      }}
                    />
                    <div className="rounded-md border border-border bg-surface px-3 py-2">
                      <div className="flex justify-between font-mono text-[10px] text-muted mb-1">
                        <span>{fi.soldCount} claimed</span>
                        <span>{remaining} left at flash price</span>
                      </div>
                      <div
                        role="progressbar"
                        aria-valuenow={pct}
                        aria-valuemin={0}
                        aria-valuemax={100}
                        aria-label={`${fi.product.title} flash sale claimed percentage`}
                        className="h-1.5 w-full overflow-hidden rounded-full bg-subtle"
                      >
                        <div
                          className="h-full bg-accent-secondary"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        ))
      )}
    </div>
  );
}
