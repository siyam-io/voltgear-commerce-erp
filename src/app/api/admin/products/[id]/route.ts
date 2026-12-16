import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requirePermission } from "@/lib/rbac";
import { logAudit } from "@/lib/audit";
import { CACHE_TAGS, revalidateStorefrontTags } from "@/lib/cache";
import { slugify } from "@/lib/utils";

const variantPatchSchema = z.object({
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

const patchSchema = z.object({
  title: z.string().min(2).max(200).optional(),
  slug: z.string().optional(),
  brandId: z.string().optional().nullable(),
  categoryId: z.string().optional(),
  shortDescription: z.string().optional().nullable(),
  description: z.string().optional(),
  specs: z.array(z.object({ key: z.string(), value: z.string() })).optional(),
  warrantyPeriod: z.string().optional(),
  warrantyPolicy: z.string().optional().nullable(),
  basePrice: z.number().nonnegative().optional(),
  compareAtPrice: z.number().nonnegative().optional().nullable(),
  costPrice: z.number().nonnegative().optional(),
  taxRate: z.number().nonnegative().optional(),
  images: z.array(z.string()).optional(),
  featured: z.boolean().optional(),
  isActive: z.boolean().optional(),
  tags: z.array(z.string()).optional(),
  metaTitle: z.string().optional().nullable(),
  metaDescription: z.string().optional().nullable(),
  ogImage: z.string().optional().nullable(),
  variants: z.array(variantPatchSchema).optional(),
});

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const auth = await requirePermission("products", "update");
  if ("error" in auth) return auth.error;

  const { id } = await params;
  const before = await prisma.product.findUnique({ where: { id }, include: { variants: true } });
  if (!before) return NextResponse.json({ error: "Product not found" }, { status: 404 });

  try {
    const body = await req.json();
    const parsed = patchSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Invalid input" }, { status: 400 });
    }

    const d = parsed.data;
    const updated = await prisma.$transaction(async (tx) => {
      await tx.product.update({
        where: { id },
        data: {
          title: d.title,
          slug: d.slug ? slugify(d.slug) : undefined,
          brandId: d.brandId === "" ? null : d.brandId,
          categoryId: d.categoryId,
          shortDescription: d.shortDescription,
          description: d.description,
          specs: d.specs,
          warrantyPeriod: d.warrantyPeriod,
          warrantyPolicy: d.warrantyPolicy,
          basePrice: d.basePrice,
          compareAtPrice: d.compareAtPrice,
          costPrice: d.costPrice,
          taxRate: d.taxRate,
          images: d.images?.filter(Boolean),
          featured: d.featured,
          isActive: d.isActive,
          tags: d.tags,
          metaTitle: d.metaTitle,
          metaDescription: d.metaDescription,
          ogImage: d.ogImage,
        },
      });

      if (d.variants && d.variants.length > 0) {
        const keepIds = d.variants.map((v) => v.id).filter(Boolean) as string[];
        await tx.productVariant.deleteMany({
          where: { productId: id, id: { notIn: keepIds } },
        });

        for (const v of d.variants) {
          if (v.id) {
            const prevVar = before.variants.find((x) => x.id === v.id);
            await tx.productVariant.update({
              where: { id: v.id },
              data: {
                name: v.name,
                color: v.color || null,
                connectorType: v.connectorType || null,
                capacity: v.capacity || null,
                sku: v.sku.trim().toUpperCase(),
                barcode: v.barcode?.trim() || null,
                price: v.price,
                compareAtPrice: v.compareAtPrice ?? null,
                costPrice: v.costPrice,
                image: v.image || null,
                stock: v.stock,
                lowStockThreshold: v.lowStockThreshold,
              },
            });
            if (prevVar && prevVar.stock !== v.stock) {
              await tx.stockLedger.create({
                data: {
                  variantId: v.id,
                  productId: id,
                  type: "ADJUSTMENT",
                  quantityChange: v.stock - prevVar.stock,
                  previousStock: prevVar.stock,
                  newStock: v.stock,
                  reason: "Edited directly via product editor",
                  actorId: auth.user.id,
                  actorName: auth.user.name,
                },
              });
            }
          } else {
            const createdVar = await tx.productVariant.create({
              data: {
                productId: id,
                name: v.name,
                color: v.color || null,
                connectorType: v.connectorType || null,
                capacity: v.capacity || null,
                sku: v.sku.trim().toUpperCase(),
                barcode: v.barcode?.trim() || null,
                price: v.price,
                compareAtPrice: v.compareAtPrice ?? null,
                costPrice: v.costPrice,
                image: v.image || null,
                stock: v.stock,
                lowStockThreshold: v.lowStockThreshold,
              },
            });
            if (v.stock > 0) {
              await tx.stockLedger.create({
                data: {
                  variantId: createdVar.id,
                  productId: id,
                  type: "STOCK_IN",
                  quantityChange: v.stock,
                  previousStock: 0,
                  newStock: v.stock,
                  reason: "Added new variant stock",
                  actorId: auth.user.id,
                  actorName: auth.user.name,
                },
              });
            }
          }
        }
      }

      return tx.product.findUnique({ where: { id }, include: { variants: true } });
    }, { maxWait: 10000, timeout: 25000 });

    await logAudit({
      actorId: auth.user.id,
      actorName: auth.user.name,
      actorEmail: auth.user.email,
      action: "UPDATE",
      module: "products",
      entityId: id,
      summary: `Updated product "${updated?.title}"`,
      before,
      after: updated,
      req,
    });

    revalidateStorefrontTags([CACHE_TAGS.products, CACHE_TAGS.categories], "storefront:");
    return NextResponse.json({ product: updated });
  } catch (err) {
    console.error("[PATCH /api/admin/products/:id]", err);
    return NextResponse.json({ error: "Failed to update product" }, { status: 400 });
  }
}

export async function DELETE(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const auth = await requirePermission("products", "delete");
  if ("error" in auth) return auth.error;

  const { id } = await params;
  const before = await prisma.product.findUnique({ where: { id } });
  if (!before) return NextResponse.json({ error: "Product not found" }, { status: 404 });

  try {
    await prisma.product.delete({ where: { id } });
    await logAudit({
      actorId: auth.user.id,
      actorName: auth.user.name,
      actorEmail: auth.user.email,
      action: "DELETE",
      module: "products",
      entityId: id,
      summary: `Deleted product "${before.title}"`,
      before,
      req,
    });
    revalidateStorefrontTags([CACHE_TAGS.products, CACHE_TAGS.categories], "storefront:");
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json(
      { error: "Cannot delete product linked to existing orders; disable it instead." },
      { status: 409 }
    );
  }
}
