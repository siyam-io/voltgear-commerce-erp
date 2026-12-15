import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requirePermission } from "@/lib/rbac";
import { hashPassword } from "@/lib/auth";
import { logAudit } from "@/lib/audit";

const patchUserSchema = z.object({
  name: z.string().min(2).optional(),
  phone: z.string().optional().nullable(),
  roleId: z.string().optional().nullable(),
  isAdmin: z.boolean().optional(),
  status: z.enum(["ACTIVE", "SUSPENDED"]).optional(),
  newPassword: z.string().min(6).optional(),
});

export async function GET(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const auth = await requirePermission("users", "read");
  if ("error" in auth) return auth.error;

  const { id } = await params;
  const orders = await prisma.order.findMany({
    where: { customerId: id },
    orderBy: { createdAt: "desc" },
    select: {
      id: true,
      orderNumber: true,
      grandTotal: true,
      status: true,
      paymentStatus: true,
      createdAt: true,
    },
  });
  return NextResponse.json({ orders });
}

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const auth = await requirePermission("users", "update");
  if ("error" in auth) return auth.error;

  const { id } = await params;
  const before = await prisma.user.findUnique({
    where: { id },
    select: { id: true, name: true, email: true, phone: true, roleId: true, isAdmin: true, status: true },
  });
  if (!before) return NextResponse.json({ error: "User not found" }, { status: 404 });

  try {
    const body = await req.json();
    const parsed = patchUserSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Invalid data" }, { status: 400 });
    }
    const d = parsed.data;
    const passwordHash = d.newPassword ? await hashPassword(d.newPassword) : undefined;

    const updated = await prisma.user.update({
      where: { id },
      data: {
        name: d.name,
        phone: d.phone,
        roleId: d.roleId === "" ? null : d.roleId,
        isAdmin: d.isAdmin,
        status: d.status,
        ...(passwordHash ? { passwordHash } : {}),
      },
      select: { id: true, name: true, email: true, phone: true, roleId: true, isAdmin: true, status: true },
    });

    await logAudit({
      actorId: auth.user.id,
      actorName: auth.user.name,
      actorEmail: auth.user.email,
      action: "UPDATE",
      module: "users",
      entityId: id,
      summary: `Updated user ${updated.email}${d.newPassword ? " (password reset)" : ""}`,
      before,
      after: updated,
      req,
    });

    return NextResponse.json({ user: updated });
  } catch {
    return NextResponse.json({ error: "Failed to update user" }, { status: 400 });
  }
}

export async function DELETE(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const auth = await requirePermission("users", "delete");
  if ("error" in auth) return auth.error;

  const { id } = await params;
  if (id === auth.user.id) {
    return NextResponse.json({ error: "Cannot delete your own active account" }, { status: 400 });
  }
  const before = await prisma.user.findUnique({
    where: { id },
    select: { id: true, name: true, email: true },
  });
  if (!before) return NextResponse.json({ error: "User not found" }, { status: 404 });

  await prisma.user.delete({ where: { id } });
  await logAudit({
    actorId: auth.user.id,
    actorName: auth.user.name,
    actorEmail: auth.user.email,
    action: "DELETE",
    module: "users",
    entityId: id,
    summary: `Deleted user ${before.email}`,
    before,
    req,
  });

  return NextResponse.json({ ok: true });
}
