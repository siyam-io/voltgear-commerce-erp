import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requirePermission } from "@/lib/rbac";
import { adjustVariantStock } from "@/services/inventory";
import { logAudit } from "@/lib/audit";
import { CACHE_TAGS, revalidateStorefrontTags } from "@/lib/cache";

const stockSchema = z.object({
  variantId: z.string().min(1),
  type: z.enum(["STOCK_IN", "STOCK_OUT", "ADJUSTMENT", "RETURN"]),
  quantity: z.number().int().refine((n) => n !== 0, "Quantity must be non-zero"),
  reason: z.string().min(2).max(240),
  referenceId: z.string().optional(),
});

export async function GET() {
  const auth = await requirePermission("products", "read");
  if ("error" in auth) return auth.error;

  const entries = await prisma.stockLedger.findMany({
    orderBy: { createdAt: "desc" },
    take: 150,
    include: {
      product: { select: { title: true } },
      variant: { select: { name: true, sku: true } },
    },
  });

  return NextResponse.json({ entries });
}

export async function POST(req: NextRequest) {
  const auth = await requirePermission("products", "update");
  if ("error" in auth) return auth.error;

  try {
    const body = await req.json();
    const parsed = stockSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Invalid input" }, { status: 400 });
    }

    const result = await adjustVariantStock({
      variantId: parsed.data.variantId,
      type: parsed.data.type,
      quantity: parsed.data.quantity,
      reason: parsed.data.reason,
      referenceId: parsed.data.referenceId,
      actorId: auth.user.id,
      actorName: auth.user.name,
    });

    await logAudit({
      actorId: auth.user.id,
      actorName: auth.user.name,
      actorEmail: auth.user.email,
      action: "STOCK_ADJUST",
      module: "products",
      entityId: result.variant.id,
      summary: `${parsed.data.type} (${result.ledger.quantityChange > 0 ? "+" : ""}${result.ledger.quantityChange}) on SKU ${result.variant.sku}: ${parsed.data.reason}`,
      before: { stock: result.ledger.previousStock },
      after: { stock: result.ledger.newStock },
      req,
    });

    revalidateStorefrontTags([CACHE_TAGS.products], "storefront:");
    return NextResponse.json(result, { status: 201 });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Stock adjustment failed" },
      { status: 400 }
    );
  }
}
