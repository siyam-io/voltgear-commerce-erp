import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requirePermission } from "@/lib/rbac";
import { logAudit } from "@/lib/audit";
import { CACHE_TAGS, revalidateStorefrontTags } from "@/lib/cache";
import { slugify } from "@/lib/utils";

const variantSchema = z.object({
  id: z.string().optional(),
  name: z.string().min(1),
  color: z.string().optional().nullable(),
  connectorType: z.string().optional().nullable(),
  capacity: z.string().optional().nullable(),
  sku: z.string().min(1),
  barcode: z.string().optional().nullable(),
  price: z.number().nonnegative(),
  compareAtPrice: z.number().nonnegative().optional().nullable(),
  costPrice: z.number().nonnegative().default(0),
  image: z.string().optional().nullable(),
  stock: z.number().int().nonnegative().default(0),
  lowStockThreshold: z.number().int().nonnegative().default(5),
});

const productSchema = z.object({
  title: z.string().min(2).max(200),
  slug: z.string().optional(),
  brandId: z.string().optional().nullable(),
  categoryId: z.string().min(1),
  shortDescription: z.string().optional().nullable(),
  description: z.string().min(1),
  specs: z.array(z.object({ key: z.string(), value: z.string() })).default([]),
  warrantyPeriod: z.string().default("6 Months Replacement Warranty"),
  warrantyPolicy: z.string().optional().nullable(),
  basePrice: z.number().nonnegative(),
  compareAtPrice: z.number().nonnegative().optional().nullable(),
  costPrice: z.number().nonnegative().default(0),
  taxRate: z.number().nonnegative().default(0),
  images: z.array(z.string()).default([]),
  featured: z.boolean().default(false),
  isActive: z.boolean().default(true),
  tags: z.array(z.string()).default([]),
  metaTitle: z.string().optional().nullable(),
  metaDescription: z.string().optional().nullable(),
  ogImage: z.string().optional().nullable(),
  variants: z.array(variantSchema).min(1),
});

export async function GET() {
  const auth = await requirePermission("products", "read");
  if ("error" in auth) return auth.error;

  const [products, categories, brands] = await Promise.all([
    prisma.product.findMany({
      orderBy: { createdAt: "desc" },
      include: {
        brand: { select: { id: true, name: true } },
        category: { select: { id: true, name: true } },
        variants: { orderBy: { createdAt: "asc" } },
      },
    }),
    prisma.category.findMany({ orderBy: { name: "asc" }, select: { id: true, name: true } }),
    prisma.brand.findMany({ orderBy: { name: "asc" }, select: { id: true, name: true } }),
  ]);

  return NextResponse.json({ products, categories, brands });
}

export async function POST(req: NextRequest) {
  const auth = await requirePermission("products", "create");
  if ("error" in auth) return auth.error;

  try {
    const body = await req.json();
    const parsed = productSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Invalid product data" }, { status: 400 });
    }

    const d = parsed.data;
    const slug = d.slug?.trim() ? slugify(d.slug) : slugify(d.title);

    const created = await prisma.$transaction(async (tx) => {
      const product = await tx.product.create({
        data: {
          title: d.title.trim(),
          slug,
          brandId: d.brandId || null,
          categoryId: d.categoryId,
          shortDescription: d.shortDescription || null,
          description: d.description,
          specs: d.specs,
          warrantyPeriod: d.warrantyPeriod,
          warrantyPolicy: d.warrantyPolicy || null,
          basePrice: d.basePrice,
          compareAtPrice: d.compareAtPrice ?? null,
          costPrice: d.costPrice,
          taxRate: d.taxRate,
          images: d.images.filter(Boolean),
          featured: d.featured,
          isActive: d.isActive,
          tags: d.tags,
          metaTitle: d.metaTitle || null,
          metaDescription: d.metaDescription || null,
          ogImage: d.ogImage || null,
          variants: {
            create: d.variants.map((v) => ({
              name: v.name,
              color: v.color || null,
              connectorType: v.connectorType || null,
              capacity: v.capacity || null,
              sku: v.sku.trim().toUpperCase(),
              barcode: v.barcode?.trim() || null,
              price: v.price,
              compareAtPrice: v.compareAtPrice ?? null,
              costPrice: v.costPrice,
              image: v.image || d.images[0] || null,
              stock: v.stock,
              lowStockThreshold: v.lowStockThreshold,
            })),
          },
        },
        include: { variants: true },
      });

      for (const v of product.variants) {
        if (v.stock > 0) {
          await tx.stockLedger.create({
            data: {
              variantId: v.id,
              productId: product.id,
              type: "STOCK_IN",
              quantityChange: v.stock,
              previousStock: 0,
              newStock: v.stock,
              reason: "Opening stock on product creation",
              actorId: auth.user.id,
              actorName: auth.user.name,
            },
          });
        }
      }

      return product;
    }, { maxWait: 10000, timeout: 25000 });

    await logAudit({
      actorId: auth.user.id,
      actorName: auth.user.name,
      actorEmail: auth.user.email,
      action: "CREATE",
      module: "products",
      entityId: created.id,
      summary: `Created product "${created.title}" with ${created.variants.length} variant(s)`,
      after: created,
      req,
    });

    revalidateStorefrontTags([CACHE_TAGS.products, CACHE_TAGS.categories], "storefront:");
    return NextResponse.json({ product: created }, { status: 201 });
  } catch (err) {
    console.error("[POST /api/admin/products]", err);
    return NextResponse.json({ error: "Failed to create product (check unique slug/SKU/barcode)" }, { status: 400 });
  }
}
