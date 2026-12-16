import React, { Suspense } from "react";
import type { Metadata } from "next";
import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { cachedQuery, CACHE_TAGS } from "@/lib/cache";
import { buildMetadata } from "@/lib/seo";
import { buildBreadcrumbSchema, buildItemListSchema } from "@/lib/structured-data";
import { JsonLd } from "@/components/shared/JsonLd";
import { ProductCardData } from "@/components/shared/ProductCard";
import { ProductsCatalogClient } from "@/components/storefront/ProductsCatalogClient";
import { Skeleton } from "@/components/ui";

export const dynamic = "force-dynamic";

interface SearchParamsShape {
  q?: string;
  category?: string;
  brand?: string;
  connector?: string;
  minPrice?: string;
  maxPrice?: string;
  inStock?: string;
  flash?: string;
  sort?: string;
  page?: string;
}

export async function generateMetadata({
  searchParams,
}: {
  searchParams: Promise<SearchParamsShape>;
}): Promise<Metadata> {
  const sp = await searchParams;
  const titleParts: string[] = [];
  if (sp.q) titleParts.push(`Search "${sp.q}"`);
  if (sp.category) titleParts.push(sp.category.replace(/-/g, " "));
  if (sp.brand) titleParts.push(sp.brand.replace(/-/g, " "));

  const title =
    titleParts.length > 0 ? `${titleParts.join(" — ")} | Catalog` : "All Accessories & Gadgets";

  return buildMetadata({
    title,
    description:
      "Shop certified GaN chargers, 140W laptop power banks, E-Marker USB-C cables, ANC earbuds, and precision electrical gadgets with official replacement warranty.",
    path: "/products",
  });
}

export default async function StorefrontProductsPage({
  searchParams,
}: {
  searchParams: Promise<SearchParamsShape>;
}) {
  const sp = await searchParams;
  const q = sp.q?.trim() || "";
  const category = sp.category?.trim() || "";
  const brand = sp.brand?.trim() || "";
  const connector = sp.connector?.trim() || "";
  const minPrice = Number(sp.minPrice || 0);
  const maxPrice = Number(sp.maxPrice || 0);
  const inStockOnly = sp.inStock === "true";
  const flashOnly = sp.flash === "true";
  const sort = sp.sort || "newest";
  const page = Math.max(1, Number(sp.page || 1));
  const limit = 12;
  const skip = (page - 1) * limit;
  const now = new Date();

  const andFilters: Prisma.ProductWhereInput[] = [{ isActive: true }];

  if (q) {
    andFilters.push({
      OR: [
        { title: { contains: q, mode: "insensitive" } },
        { shortDescription: { contains: q, mode: "insensitive" } },
        { description: { contains: q, mode: "insensitive" } },
        { brand: { name: { contains: q, mode: "insensitive" } } },
        { category: { name: { contains: q, mode: "insensitive" } } },
        { variants: { some: { sku: { contains: q, mode: "insensitive" } } } },
        { variants: { some: { barcode: { contains: q, mode: "insensitive" } } } },
      ],
    });
  }

  if (category) {
    andFilters.push({
      OR: [{ category: { slug: category } }, { category: { parent: { slug: category } } }],
    });
  }

  if (brand) {
    andFilters.push({ brand: { slug: brand } });
  }

  if (minPrice > 0) {
    andFilters.push({ basePrice: { gte: minPrice } });
  }

  if (maxPrice > 0) {
    andFilters.push({ basePrice: { lte: maxPrice } });
  }

  if (connector) {
    andFilters.push({
      variants: {
        some: { isActive: true, connectorType: { contains: connector, mode: "insensitive" } },
      },
    });
  }

  if (inStockOnly) {
    andFilters.push({
      variants: { some: { isActive: true, stock: { gt: 0 } } },
    });
  }

  if (flashOnly) {
    andFilters.push({
      flashSaleItems: {
        some: {
          flashSale: { isActive: true, startAt: { lte: now }, endAt: { gte: now } },
        },
      },
    });
  }

  const where: Prisma.ProductWhereInput = { AND: andFilters };

  const orderBy: Prisma.ProductOrderByWithRelationInput =
    sort === "price_asc"
      ? { basePrice: "asc" }
      : sort === "price_desc"
        ? { basePrice: "desc" }
        : sort === "name_asc"
          ? { title: "asc" }
          : sort === "top_rated"
            ? { reviews: { _count: "desc" } }
            : { createdAt: "desc" };

  const [total, rawProducts, facets] = await Promise.all([
    prisma.product.count({ where }),
    prisma.product.findMany({
      where,
      orderBy,
      skip,
      take: limit,
      select: {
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
          orderBy: { price: "asc" },
          select: { id: true, name: true, sku: true, price: true, stock: true, image: true },
        },
        flashSaleItems: {
          where: { flashSale: { isActive: true, startAt: { lte: now }, endAt: { gte: now } } },
          select: { flashPrice: true },
        },
      },
    }),
    cachedQuery(
      "storefront:facets",
      60_000,
      async () => {
        const [cats, brands, conns] = await Promise.all([
          prisma.category.findMany({
            where: { isActive: true },
            orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
            select: { slug: true, name: true, _count: { select: { products: true } } },
          }),
          prisma.brand.findMany({
            where: { isActive: true },
            orderBy: { name: "asc" },
            select: { slug: true, name: true, _count: { select: { products: true } } },
          }),
          prisma.productVariant.findMany({
            where: { isActive: true, connectorType: { not: null } },
            distinct: ["connectorType"],
            select: { connectorType: true },
            orderBy: { connectorType: "asc" },
          }),
        ]);
        return {
          categories: cats.map((c) => ({ slug: c.slug, name: c.name, count: c._count.products })),
          brands: brands.map((b) => ({ slug: b.slug, name: b.name, count: b._count.products })),
          connectors: conns.map((v) => v.connectorType).filter((x): x is string => Boolean(x)),
        };
      },
      [CACHE_TAGS.categories, CACHE_TAGS.products]
    ),
  ]);

  const products: ProductCardData[] = rawProducts.map((p) => ({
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
  }));

  const totalPages = Math.max(1, Math.ceil(total / limit));

  const breadcrumbSchema = buildBreadcrumbSchema([
    { name: "Home", url: "/" },
    { name: "Products", url: "/products" },
  ]);

  const itemListSchema = buildItemListSchema({
    name: "All Accessories & Gadgets",
    url: "/products",
    items: products.map((p) => ({
      name: p.title,
      url: `/products/${p.slug}`,
      image: p.image,
      price: p.flashPrice ?? p.basePrice,
    })),
  });

  return (
    <>
      <JsonLd data={[breadcrumbSchema, itemListSchema]} />
      <Suspense
        fallback={
          <div className="mx-auto max-w-7xl px-4 py-8">
            <Skeleton className="h-96 w-full" />
          </div>
        }
      >
        <ProductsCatalogClient
          products={products}
          facets={facets}
          pagination={{ page, limit, total, totalPages }}
        />
      </Suspense>
    </>
  );
}
