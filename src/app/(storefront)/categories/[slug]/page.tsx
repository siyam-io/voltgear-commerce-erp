import React from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { buildMetadata } from "@/lib/seo";
import { buildBreadcrumbSchema, buildItemListSchema } from "@/lib/structured-data";
import { JsonLd } from "@/components/shared/JsonLd";
import { ProductCard } from "@/components/shared/ProductCard";
import { Breadcrumb, EmptyState } from "@/components/ui";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const category = await prisma.category.findUnique({
    where: { slug },
    select: {
      name: true,
      slug: true,
      description: true,
      image: true,
      seoTitle: true,
      seoDescription: true,
      metaTitle: true,
      metaDescription: true,
      ogImage: true,
    },
  });

  if (!category) {
    return buildMetadata({ title: "Category Not Found", path: `/categories/${slug}`, noIndex: true });
  }

  return buildMetadata({
    title: category.metaTitle || category.seoTitle || category.name,
    description:
      category.metaDescription ||
      category.seoDescription ||
      category.description ||
      `Shop authentic ${category.name} with verified official warranty and fast nationwide shipping.`,
    image: category.ogImage || category.image,
    path: `/categories/${category.slug}`,
  });
}

export default async function CategoryDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ sort?: string; page?: string }>;
}) {
  const { slug } = await params;
  const sp = await searchParams;
  const sort = sp.sort || "newest";
  const page = Math.max(1, Number(sp.page || 1));
  const limit = 12;
  const skip = (page - 1) * limit;
  const now = new Date();

  const category = await prisma.category.findUnique({
    where: { slug },
    select: { id: true, name: true, slug: true, description: true },
  });

  if (!category) notFound();

  const where: Prisma.ProductWhereInput = {
    isActive: true,
    OR: [{ categoryId: category.id }, { category: { parentId: category.id } }],
  };

  const orderBy: Prisma.ProductOrderByWithRelationInput =
    sort === "price_asc"
      ? { basePrice: "asc" }
      : sort === "price_desc"
        ? { basePrice: "desc" }
        : { createdAt: "desc" };

  const [total, products] = await Promise.all([
    prisma.product.count({ where }),
    prisma.product.findMany({
      where,
      orderBy,
      skip,
      take: limit,
      include: {
        brand: { select: { name: true } },
        category: { select: { name: true } },
        variants: { where: { isActive: true }, orderBy: { price: "asc" } },
        flashSaleItems: {
          where: { flashSale: { isActive: true, startAt: { lte: now }, endAt: { gte: now } } },
        },
      },
    }),
  ]);

  const totalPages = Math.max(1, Math.ceil(total / limit));

  const breadcrumbSchema = buildBreadcrumbSchema([
    { name: "Home", url: "/" },
    { name: "Categories", url: "/categories" },
    { name: category.name, url: `/categories/${category.slug}` },
  ]);

  const itemListSchema = buildItemListSchema({
    name: `${category.name} Products`,
    url: `/categories/${category.slug}`,
    items: products.map((p) => ({
      name: p.title,
      url: `/products/${p.slug}`,
      image: p.images[0] || null,
      price: p.flashSaleItems[0]?.flashPrice ?? p.basePrice,
    })),
  });

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 space-y-6">
      <JsonLd data={[breadcrumbSchema, itemListSchema]} />

      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div className="space-y-1.5">
          <Breadcrumb
            items={[
              { label: "Home", href: "/" },
              { label: "Categories", href: "/categories" },
              { label: category.name },
            ]}
          />
          <h1 className="text-2xl font-bold tracking-tight text-primary">{category.name}</h1>
          {category.description && (
            <p className="text-xs text-muted max-w-2xl">{category.description}</p>
          )}
        </div>

        <nav aria-label="Sort products" className="flex items-center gap-1.5 text-xs">
          {[
            { key: "newest", label: "Newest" },
            { key: "price_asc", label: "Price: Low-High" },
            { key: "price_desc", label: "Price: High-Low" },
          ].map((opt) => (
            <Link
              key={opt.key}
              href={`/categories/${slug}?sort=${opt.key}`}
              aria-current={sort === opt.key ? "page" : undefined}
              className={`rounded-md border px-2.5 py-1.5 font-medium ${
                sort === opt.key
                  ? "border-accent bg-accent text-accent-foreground"
                  : "border-border bg-surface text-secondary hover:text-primary"
              }`}
            >
              {opt.label}
            </Link>
          ))}
        </nav>
      </div>

      {products.length === 0 ? (
        <EmptyState
          title="No products in this category yet"
          description="Check back soon for new stock."
        />
      ) : (
        <>
          <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
            {products.map((p) => (
              <ProductCard
                key={p.id}
                product={{
                  id: p.id,
                  title: p.title,
                  slug: p.slug,
                  brandName: p.brand?.name ?? null,
                  categoryName: p.category.name,
                  warrantyPeriod: p.warrantyPeriod,
                  basePrice: p.basePrice,
                  compareAtPrice: p.compareAtPrice,
                  flashPrice: p.flashSaleItems[0]?.flashPrice ?? null,
                  image: p.images[0] || null,
                  totalStock: p.variants.reduce((s, v) => s + v.stock, 0),
                  defaultVariant: p.variants[0] || null,
                }}
              />
            ))}
          </div>

          {totalPages > 1 && (
            <nav
              aria-label="Pagination"
              className="flex items-center justify-between border-t border-border pt-4 text-xs"
            >
              <span className="text-muted tabular-nums">
                Page {page} of {totalPages} ({total} items)
              </span>
              <div className="flex gap-2">
                {page > 1 && (
                  <Link
                    href={`/categories/${slug}?sort=${sort}&page=${page - 1}`}
                    className="rounded-md border border-border-strong bg-surface px-3 py-1.5 font-medium text-primary hover:bg-subtle"
                  >
                    Previous
                  </Link>
                )}
                {page < totalPages && (
                  <Link
                    href={`/categories/${slug}?sort=${sort}&page=${page + 1}`}
                    className="rounded-md border border-border-strong bg-surface px-3 py-1.5 font-medium text-primary hover:bg-subtle"
                  >
                    Next
                  </Link>
                )}
              </div>
            </nav>
          )}
        </>
      )}
    </div>
  );
}
