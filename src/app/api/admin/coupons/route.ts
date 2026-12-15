import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requirePermission } from "@/lib/rbac";
import { logAudit } from "@/lib/audit";

const couponSchema = z.object({
  code: z.string().min(2).max(40),
  description: z.string().optional().nullable(),
  type: z.enum(["PERCENTAGE", "FIXED"]),
  value: z.number().positive(),
  minSpend: z.number().nonnegative().default(0),
  maxDiscount: z.number().nonnegative().optional().nullable(),
  usageLimit: z.number().int().positive().optional().nullable(),
  perUserLimit: z.number().int().positive().optional().nullable(),
  startAt: z.string().optional().nullable(),
  endAt: z.string().optional().nullable(),
  isActive: z.boolean().default(true),
});

export async function GET() {
  const auth = await requirePermission("coupons", "read");
  if ("error" in auth) return auth.error;

  const coupons = await prisma.coupon.findMany({ orderBy: { createdAt: "desc" } });
  return NextResponse.json({ coupons });
}

export async function POST(req: NextRequest) {
  const auth = await requirePermission("coupons", "create");
  if ("error" in auth) return auth.error;

  try {
    const body = await req.json();
    const parsed = couponSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Invalid coupon" }, { status: 400 });
    }
    const d = parsed.data;
    const created = await prisma.coupon.create({
      data: {
        code: d.code.trim().toUpperCase(),
        description: d.description || null,
        type: d.type,
        value: d.value,
        minSpend: d.minSpend,
        maxDiscount: d.maxDiscount ?? null,
        usageLimit: d.usageLimit ?? null,
        perUserLimit: d.perUserLimit ?? null,
        startAt: d.startAt ? new Date(d.startAt) : null,
        endAt: d.endAt ? new Date(d.endAt) : null,
        isActive: d.isActive,
      },
    });

    await logAudit({
      actorId: auth.user.id,
      actorName: auth.user.name,
      actorEmail: auth.user.email,
      action: "CREATE",
      module: "coupons",
      entityId: created.id,
      summary: `Created coupon ${created.code}`,
      after: created,
      req,
    });

    return NextResponse.json({ coupon: created }, { status: 201 });
  } catch {
    return NextResponse.json({ error: "Coupon code may already exist" }, { status: 400 });
  }
}
