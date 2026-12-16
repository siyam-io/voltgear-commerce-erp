import React from "react";
import type { Metadata } from "next";
import Link from "next/link";
import Image from "next/image";
import { prisma } from "@/lib/prisma";
import { cachedQuery, CACHE_TAGS } from "@/lib/cache";
import { buildMetadata } from "@/lib/seo";
import { buildBreadcrumbSchema, buildItemListSchema } from "@/lib/structured-data";
import { JsonLd } from "@/components/shared/JsonLd";
import { Breadcrumb } from "@/components/ui/Breadcrumb";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  return buildMetadata({
    title: "Hardware Categories",
    description:
      "Browse all certified mobile power, GaN chargers, power banks, braided cables, audio, and connectivity hardware categories.",
    path: "/categories",
  });
}

export default async function CategoriesDirectoryPage() {
  const categories = await cachedQuery(
    "storefront:categories:all",
    60_000,
    () =>
      prisma.category.findMany({
        where: { isActive: true },
        orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
        select: {
          id: true,
          name: true,
          slug: true,
          description: true,
          image: true,
          parent: { select: { name: true } },
          _count: { select: { products: true } },
        },
      }),
    [CACHE_TAGS.categories]
  );

  const breadcrumbSchema = buildBreadcrumbSchema([
    { name: "Home", url: "/" },
    { name: "Categories", url: "/categories" },
  ]);

  const itemListSchema = buildItemListSchema({
    name: "Hardware Categories",
    url: "/categories",
    items: categories.map((cat) => ({
      name: cat.name,
      url: `/categories/${cat.slug}`,
      image: cat.image,
    })),
  });

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 space-y-6">
      <JsonLd data={[breadcrumbSchema, itemListSchema]} />

      <div className="space-y-1.5">
        <Breadcrumb items={[{ label: "Home", href: "/" }, { label: "Categories" }]} />
        <h1 className="text-2xl font-bold tracking-tight text-primary">Hardware Categories</h1>
        <p className="text-xs text-muted">
          Browse all mobile power, charging, audio, and connectivity categories.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {categories.map((cat) => {
          const catImg = cat.image || `/api/placeholder?title=${encodeURIComponent(cat.name)}`;
          return (
            <Link
              key={cat.id}
              href={`/categories/${cat.slug}`}
              className="group overflow-hidden rounded-lg border border-border bg-surface hover:border-border-strong transition-colors"
            >
              <div className="relative aspect-[16/9] bg-subtle overflow-hidden">
                <Image
                  src={catImg}
                  alt={`${cat.name} — mobile hardware category`}
                  fill
                  loading="lazy"
                  unoptimized={!cat.image}
                  sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
                  className="object-cover group-hover:scale-[1.02] transition-transform"
                />
              </div>
              <div className="p-4">
                <div className="flex items-center justify-between">
                  <h2 className="text-sm font-semibold text-primary">{cat.name}</h2>
                  <span className="font-mono text-xs text-muted tabular-nums">
                    {cat._count.products} products
                  </span>
                </div>
                {cat.parent && (
                  <div className="text-[11px] text-muted mt-0.5">
                    Subcategory of {cat.parent.name}
                  </div>
                )}
                {cat.description && (
                  <p className="mt-1.5 text-xs text-secondary line-clamp-2">{cat.description}</p>
                )}
              </div>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
