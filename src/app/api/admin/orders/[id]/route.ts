import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { OrderStatus, PaymentStatus } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { requirePermission } from "@/lib/rbac";
import { logAudit } from "@/lib/audit";
import { dispatchOrderNotification } from "@/lib/notifications";
import { roundMoney } from "@/lib/utils";

const patchOrderSchema = z.object({
  status: z.nativeEnum(OrderStatus).optional(),
  paymentStatus: z.nativeEnum(PaymentStatus).optional(),
  courierName: z.string().optional().nullable(),
  trackingCode: z.string().optional().nullable(),
  notes: z.string().optional().nullable(),
  statusNote: z.string().optional(),
  items: z
    .array(
      z.object({
        id: z.string(),
        quantity: z.number().int().min(1),
        unitPrice: z.number().nonnegative(),
      })
    )
    .optional(),
});

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const auth = await requirePermission("orders", "update");
  if ("error" in auth) return auth.error;

  const { id } = await params;
  const before = await prisma.order.findUnique({ where: { id }, include: { items: true } });
  if (!before) return NextResponse.json({ error: "Order not found" }, { status: 404 });

  try {
    const body = await req.json();
    const parsed = patchOrderSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Invalid payload" }, { status: 400 });
    }

    const d = parsed.data;
    const statusChanged = d.status && d.status !== before.status;

    const updated = await prisma.$transaction(async (tx) => {
      let subtotal = before.subtotal;
      if (d.items && d.items.length > 0) {
        subtotal = 0;
        for (const it of d.items) {
          const lineTotal = roundMoney(it.quantity * it.unitPrice);
          subtotal = roundMoney(subtotal + lineTotal);
          await tx.orderItem.update({
            where: { id: it.id },
            data: { quantity: it.quantity, unitPrice: it.unitPrice, lineTotal },
          });
        }
      }

      const grandTotal = Math.max(
        0,
        roundMoney(subtotal - before.discountTotal + before.taxTotal + before.shippingFee)
      );

      const ord = await tx.order.update({
        where: { id },
        data: {
          status: d.status ?? before.status,
          paymentStatus: d.paymentStatus ?? before.paymentStatus,
          courierName: d.courierName !== undefined ? d.courierName : before.courierName,
          trackingCode: d.trackingCode !== undefined ? d.trackingCode : before.trackingCode,
          notes: d.notes !== undefined ? d.notes : before.notes,
          subtotal,
          grandTotal,
        },
        include: { items: true, statusHistory: { orderBy: { createdAt: "desc" } } },
      });

      if (statusChanged && d.status) {
        await tx.orderStatusHistory.create({
          data: {
            orderId: id,
            fromStatus: before.status,
            toStatus: d.status,
            note: d.statusNote || `Status changed from ${before.status} to ${d.status}`,
            actorName: auth.user.name,
          },
        });
      }

      return tx.order.findUnique({
        where: { id },
        include: { items: true, statusHistory: { orderBy: { createdAt: "desc" } } },
      });
    }, { maxWait: 10000, timeout: 25000 });

    await logAudit({
      actorId: auth.user.id,
      actorName: auth.user.name,
      actorEmail: auth.user.email,
      action: statusChanged ? "STATUS_CHANGE" : "UPDATE",
      module: "orders",
      entityId: id,
      summary: statusChanged
        ? `Order ${before.orderNumber} status: ${before.status} -> ${d.status}`
        : `Updated order ${before.orderNumber}`,
      before: { status: before.status, paymentStatus: before.paymentStatus, courierName: before.courierName, trackingCode: before.trackingCode },
      after: { status: updated?.status, paymentStatus: updated?.paymentStatus, courierName: updated?.courierName, trackingCode: updated?.trackingCode },
      req,
    });

    if (statusChanged && updated) {
      void dispatchOrderNotification(
        "status_updated",
        { email: updated.customerEmail, phone: updated.customerPhone },
        {
          orderNumber: updated.orderNumber,
          customerName: updated.customerName,
          status: updated.status,
          courierName: updated.courierName ?? "Assigned Courier",
          trackingCode: updated.trackingCode ?? "Pending",
        }
      );
    }

    return NextResponse.json({ order: updated });
  } catch (err) {
    console.error("[PATCH /api/admin/orders/:id]", err);
    return NextResponse.json({ error: "Failed to update order" }, { status: 400 });
  }
}

export async function DELETE(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const auth = await requirePermission("orders", "delete");
  if ("error" in auth) return auth.error;

  const { id } = await params;
  const before = await prisma.order.findUnique({ where: { id } });
  if (!before) return NextResponse.json({ error: "Order not found" }, { status: 404 });

  await prisma.order.delete({ where: { id } });
  await logAudit({
    actorId: auth.user.id,
    actorName: auth.user.name,
    actorEmail: auth.user.email,
    action: "DELETE",
    module: "orders",
    entityId: id,
    summary: `Deleted order ${before.orderNumber}`,
    before,
    req,
  });

  return NextResponse.json({ ok: true });
}
