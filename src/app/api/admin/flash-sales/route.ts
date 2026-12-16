import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requirePermission } from "@/lib/rbac";
import { logAudit } from "@/lib/audit";
import { CACHE_TAGS, revalidateStorefrontTags } from "@/lib/cache";
import { slugify } from "@/lib/utils";

const flashSaleSchema = z.object({
  title: z.string().min(2),
  slug: z.string().optional(),
  description: z.string().optional().nullable(),
  bannerImage: z.string().optional().nullable(),
  startAt: z.string(),
  endAt: z.string(),
  isActive: z.boolean().default(true),
  items: z
    .array(
      z.object({
        productId: z.string().min(1),
        flashPrice: z.number().nonnegative(),
        stockCap: z.number().int().min(1).default(20),
      })
    )
    .default([]),
});

export async function GET() {
  const auth = await requirePermission("flash_sales", "read");
  if ("error" in auth) return auth.error;

  const [flashSales, products] = await Promise.all([
    prisma.flashSale.findMany({
      orderBy: { createdAt: "desc" },
      include: {
        items: {
          include: {
            product: { select: { id: true, title: true, basePrice: true } },
          },
        },
      },
    }),
    prisma.product.findMany({
      where: { isActive: true },
      select: { id: true, title: true, basePrice: true },
      orderBy: { title: "asc" },
    }),
  ]);

  return NextResponse.json({ flashSales, products });
}

export async function POST(req: NextRequest) {
  const auth = await requirePermission("flash_sales", "create");
  if ("error" in auth) return auth.error;

  try {
    const body = await req.json();
    const parsed = flashSaleSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Invalid data" }, { status: 400 });
    }
    const d = parsed.data;
    const created = await prisma.flashSale.create({
      data: {
        title: d.title,
        slug: d.slug?.trim() ? slugify(d.slug) : `${slugify(d.title)}-${Date.now().toString().slice(-4)}`,
        description: d.description || null,
        bannerImage: d.bannerImage || null,
        startAt: new Date(d.startAt),
        endAt: new Date(d.endAt),
        isActive: d.isActive,
        items: {
          create: d.items.map((it) => ({
            productId: it.productId,
            flashPrice: it.flashPrice,
            stockCap: it.stockCap,
          })),
        },
      },
      include: { items: true },
    });

    await logAudit({
      actorId: auth.user.id,
      actorName: auth.user.name,
      actorEmail: auth.user.email,
      action: "CREATE",
      module: "flash_sales",
      entityId: created.id,
      summary: `Created flash sale "${created.title}"`,
      after: created,
      req,
    });

    revalidateStorefrontTags([CACHE_TAGS.flashSales, CACHE_TAGS.products], "storefront:");
    return NextResponse.json({ flashSale: created }, { status: 201 });
  } catch (err) {
    console.error("[POST /api/admin/flash-sales]", err);
    return NextResponse.json({ error: "Failed to create flash sale" }, { status: 400 });
  }
}
