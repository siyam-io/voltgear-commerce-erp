import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { PaymentMethod } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { requirePermission } from "@/lib/rbac";
import { createOrderAtomic } from "@/services/orders";
import { logAudit } from "@/lib/audit";

const posOrderSchema = z.object({
  customerId: z.string().optional().nullable(),
  customerName: z.string().min(1).default("Walk-in Customer"),
  customerPhone: z.string().min(1).default("N/A"),
  customerEmail: z.string().optional().nullable(),
  paymentMethod: z.nativeEnum(PaymentMethod).default("CASH"),
  couponCode: z.string().optional().nullable(),
  cartDiscount: z.number().nonnegative().default(0),
  notes: z.string().optional().nullable(),
  items: z
    .array(
      z.object({
        variantId: z.string().min(1),
        quantity: z.number().int().min(1),
        itemDiscount: z.number().nonnegative().default(0),
      })
    )
    .min(1),
});

export async function GET() {
  const auth = await requirePermission("pos", "read");
  if ("error" in auth) return auth.error;

  const [products, categories, brands, customers] = await Promise.all([
    prisma.product.findMany({
      where: { isActive: true },
      include: {
        category: { select: { id: true, name: true } },
        brand: { select: { id: true, name: true } },
        variants: { where: { isActive: true }, orderBy: { createdAt: "asc" } },
      },
      orderBy: { title: "asc" },
    }),
    prisma.category.findMany({ where: { isActive: true }, orderBy: { sortOrder: "asc" }, select: { id: true, name: true } }),
    prisma.brand.findMany({ where: { isActive: true }, orderBy: { name: "asc" }, select: { id: true, name: true } }),
    prisma.user.findMany({
      where: { isAdmin: false, status: "ACTIVE" },
      select: { id: true, name: true, phone: true, email: true },
      orderBy: { name: "asc" },
      take: 100,
    }),
  ]);

  return NextResponse.json({ products, categories, brands, customers });
}

export async function POST(req: NextRequest) {
  const auth = await requirePermission("pos", "create");
  if ("error" in auth) return auth.error;

  try {
    const body = await req.json();
    const parsed = posOrderSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Invalid POS checkout" }, { status: 400 });
    }

    const d = parsed.data;
    const order = await createOrderAtomic({
      source: "POS",
      customerId: d.customerId || null,
      customerName: d.customerName,
      customerPhone: d.customerPhone,
      customerEmail: d.customerEmail || null,
      shippingAddress: "In-Store Counter Pickup",
      shippingCity: "Store Counter",
      paymentMethod: d.paymentMethod,
      paymentStatus: "PAID",
      couponCode: d.couponCode || null,
      cartDiscount: d.cartDiscount,
      notes: d.notes || null,
      cashierId: auth.user.id,
      actorName: auth.user.name,
      items: d.items,
    });

    await logAudit({
      actorId: auth.user.id,
      actorName: auth.user.name,
      actorEmail: auth.user.email,
      action: "CREATE",
      module: "pos",
      entityId: order.id,
      summary: `Completed POS sale ${order.orderNumber} (${order.items.length} items, total ${order.grandTotal})`,
      after: { orderNumber: order.orderNumber, grandTotal: order.grandTotal, paymentMethod: order.paymentMethod },
      req,
    });

    return NextResponse.json({ order }, { status: 201 });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "POS checkout failed" },
      { status: 400 }
    );
  }
}
