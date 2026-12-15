import { NextRequest, NextResponse } from "next/server";
import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { cachedQuery } from "@/lib/cache";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const q = searchParams.get("q")?.trim() || "";
  const category = searchParams.get("category")?.trim() || "";
  const brand = searchParams.get("brand")?.trim() || "";
  const connector = searchParams.get("connector")?.trim() || "";
  const minPrice = Number(searchParams.get("minPrice") || 0);
  const maxPrice = Number(searchParams.get("maxPrice") || 0);
  const inStockOnly = searchParams.get("inStock") === "true";
  const flashOnly = searchParams.get("flash") === "true";
  const sort = searchParams.get("sort") || "newest";
  const page = Math.max(1, Number(searchParams.get("page") || 1));
  const limit = Math.min(48, Math.max(1, Number(searchParams.get("limit") || 12)));
  const includeFacets = searchParams.get("facets") === "true";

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
      variants: { some: { isActive: true, connectorType: { contains: connector, mode: "insensitive" } } },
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

  const skip = (page - 1) * limit;

  const [total, products, facetsData] = await Promise.all([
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
        reviews: { where: { status: "APPROVED" }, select: { rating: true } },
      },
    }),
    includeFacets
      ? cachedQuery("storefront:facets", 60_000, async () => {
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
        })
      : Promise.resolve(null),
  ]);

  const mapped = products.map((p) => {
    const totalStock = p.variants.reduce((s, v) => s + v.stock, 0);
    const activeFlash = p.flashSaleItems[0];
    const avgRating = p.reviews.length
      ? p.reviews.reduce((s, r) => s + r.rating, 0) / p.reviews.length
      : 0;
    return {
      id: p.id,
      title: p.title,
      slug: p.slug,
      brandName: p.brand?.name ?? null,
      categoryName: p.category.name,
      warrantyPeriod: p.warrantyPeriod,
      basePrice: p.basePrice,
      compareAtPrice: p.compareAtPrice,
      flashPrice: activeFlash ? activeFlash.flashPrice : null,
      image: p.images[0] || null,
      totalStock,
      avgRating,
      defaultVariant: p.variants[0]
        ? {
            id: p.variants[0].id,
            name: p.variants[0].name,
            sku: p.variants[0].sku,
            price: p.variants[0].price,
            stock: p.variants[0].stock,
            image: p.variants[0].image,
          }
        : null,
    };
  });

  const totalPages = Math.max(1, Math.ceil(total / limit));

  return NextResponse.json({
    products: mapped,
    pagination: {
      page,
      limit,
      total,
      totalPages,
    },
    ...(facetsData ? { facets: facetsData } : {}),
  });
}
