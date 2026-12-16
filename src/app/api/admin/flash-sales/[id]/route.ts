import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requirePermission } from "@/lib/rbac";
import { logAudit } from "@/lib/audit";
import { CACHE_TAGS, revalidateStorefrontTags } from "@/lib/cache";

const patchSchema = z.object({
  title: z.string().min(2).optional(),
  description: z.string().optional().nullable(),
  bannerImage: z.string().optional().nullable(),
  startAt: z.string().optional(),
  endAt: z.string().optional(),
  isActive: z.boolean().optional(),
  items: z
    .array(
      z.object({
        productId: z.string().min(1),
        flashPrice: z.number().nonnegative(),
        stockCap: z.number().int().min(1).default(20),
      })
    )
    .optional(),
});

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const auth = await requirePermission("flash_sales", "update");
  if ("error" in auth) return auth.error;

  const { id } = await params;
  const before = await prisma.flashSale.findUnique({ where: { id }, include: { items: true } });
  if (!before) return NextResponse.json({ error: "Flash sale not found" }, { status: 404 });

  try {
    const body = await req.json();
    const parsed = patchSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Invalid input" }, { status: 400 });
    }
    const d = parsed.data;

    const updated = await prisma.$transaction(async (tx) => {
      if (d.items) {
        await tx.flashSaleItem.deleteMany({ where: { flashSaleId: id } });
      }
      return tx.flashSale.update({
        where: { id },
        data: {
          title: d.title,
          description: d.description,
          bannerImage: d.bannerImage,
          startAt: d.startAt ? new Date(d.startAt) : undefined,
          endAt: d.endAt ? new Date(d.endAt) : undefined,
          isActive: d.isActive,
          ...(d.items
            ? {
                items: {
                  create: d.items.map((it) => ({
                    productId: it.productId,
                    flashPrice: it.flashPrice,
                    stockCap: it.stockCap,
                  })),
                },
              }
            : {}),
        },
        include: { items: true },
      });
    }, { maxWait: 10000, timeout: 25000 });

    await logAudit({
      actorId: auth.user.id,
      actorName: auth.user.name,
      actorEmail: auth.user.email,
      action: "UPDATE",
      module: "flash_sales",
      entityId: id,
      summary: `Updated flash sale "${updated.title}"`,
      before,
      after: updated,
      req,
    });

    revalidateStorefrontTags([CACHE_TAGS.flashSales, CACHE_TAGS.products], "storefront:");
    return NextResponse.json({ flashSale: updated });
  } catch {
    return NextResponse.json({ error: "Failed to update flash sale" }, { status: 400 });
  }
}

export async function DELETE(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const auth = await requirePermission("flash_sales", "delete");
  if ("error" in auth) return auth.error;

  const { id } = await params;
  const before = await prisma.flashSale.findUnique({ where: { id } });
  if (!before) return NextResponse.json({ error: "Not found" }, { status: 404 });

  await prisma.flashSale.delete({ where: { id } });
  await logAudit({
    actorId: auth.user.id,
    actorName: auth.user.name,
    actorEmail: auth.user.email,
    action: "DELETE",
    module: "flash_sales",
    entityId: id,
    summary: `Deleted flash sale "${before.title}"`,
    before,
    req,
  });

  revalidateStorefrontTags([CACHE_TAGS.flashSales, CACHE_TAGS.products], "storefront:");
  return NextResponse.json({ ok: true });
}
