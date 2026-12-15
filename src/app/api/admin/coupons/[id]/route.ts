import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requirePermission } from "@/lib/rbac";
import { logAudit } from "@/lib/audit";

const patchSchema = z.object({
  code: z.string().min(2).max(40).optional(),
  description: z.string().optional().nullable(),
  type: z.enum(["PERCENTAGE", "FIXED"]).optional(),
  value: z.number().positive().optional(),
  minSpend: z.number().nonnegative().optional(),
  maxDiscount: z.number().nonnegative().optional().nullable(),
  usageLimit: z.number().int().positive().optional().nullable(),
  perUserLimit: z.number().int().positive().optional().nullable(),
  startAt: z.string().optional().nullable(),
  endAt: z.string().optional().nullable(),
  isActive: z.boolean().optional(),
});

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const auth = await requirePermission("coupons", "update");
  if ("error" in auth) return auth.error;

  const { id } = await params;
  const before = await prisma.coupon.findUnique({ where: { id } });
  if (!before) return NextResponse.json({ error: "Coupon not found" }, { status: 404 });

  try {
    const body = await req.json();
    const parsed = patchSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Invalid input" }, { status: 400 });
    }
    const d = parsed.data;
    const updated = await prisma.coupon.update({
      where: { id },
      data: {
        ...d,
        code: d.code ? d.code.trim().toUpperCase() : undefined,
        startAt: d.startAt === null ? null : d.startAt ? new Date(d.startAt) : undefined,
        endAt: d.endAt === null ? null : d.endAt ? new Date(d.endAt) : undefined,
      },
    });

    await logAudit({
      actorId: auth.user.id,
      actorName: auth.user.name,
      actorEmail: auth.user.email,
      action: "UPDATE",
      module: "coupons",
      entityId: id,
      summary: `Updated coupon ${updated.code}`,
      before,
      after: updated,
      req,
    });

    return NextResponse.json({ coupon: updated });
  } catch {
    return NextResponse.json({ error: "Failed to update coupon" }, { status: 400 });
  }
}

export async function DELETE(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const auth = await requirePermission("coupons", "delete");
  if ("error" in auth) return auth.error;

  const { id } = await params;
  const before = await prisma.coupon.findUnique({ where: { id } });
  if (!before) return NextResponse.json({ error: "Coupon not found" }, { status: 404 });

  await prisma.coupon.delete({ where: { id } });
  await logAudit({
    actorId: auth.user.id,
    actorName: auth.user.name,
    actorEmail: auth.user.email,
    action: "DELETE",
    module: "coupons",
    entityId: id,
    summary: `Deleted coupon ${before.code}`,
    before,
    req,
  });

  return NextResponse.json({ ok: true });
}
