import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requirePermission } from "@/lib/rbac";
import { hashPassword } from "@/lib/auth";
import { logAudit } from "@/lib/audit";

const createUserSchema = z.object({
  name: z.string().min(2),
  email: z.string().email(),
  phone: z.string().optional().nullable(),
  password: z.string().min(6),
  roleId: z.string().optional().nullable(),
  isAdmin: z.boolean().default(false),
  status: z.enum(["ACTIVE", "SUSPENDED"]).default("ACTIVE"),
});

export async function GET() {
  const auth = await requirePermission("users", "read");
  if ("error" in auth) return auth.error;

  const [users, roles] = await Promise.all([
    prisma.user.findMany({
      orderBy: { createdAt: "desc" },
      select: {
        id: true,
        name: true,
        email: true,
        phone: true,
        isAdmin: true,
        status: true,
        roleId: true,
        role: { select: { id: true, name: true, slug: true } },
        lastLoginAt: true,
        createdAt: true,
        _count: { select: { orders: true } },
      },
    }),
    prisma.role.findMany({ orderBy: { name: "asc" }, select: { id: true, name: true, slug: true } }),
  ]);

  return NextResponse.json({ users, roles });
}

export async function POST(req: NextRequest) {
  const auth = await requirePermission("users", "create");
  if ("error" in auth) return auth.error;

  try {
    const body = await req.json();
    const parsed = createUserSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Invalid user" }, { status: 400 });
    }
    const d = parsed.data;
    const passwordHash = await hashPassword(d.password);
    const created = await prisma.user.create({
      data: {
        name: d.name.trim(),
        email: d.email.toLowerCase().trim(),
        phone: d.phone || null,
        passwordHash,
        roleId: d.isAdmin ? d.roleId || null : null,
        isAdmin: d.isAdmin,
        status: d.status,
      },
      select: { id: true, name: true, email: true, isAdmin: true, status: true, roleId: true },
    });

    await logAudit({
      actorId: auth.user.id,
      actorName: auth.user.name,
      actorEmail: auth.user.email,
      action: "CREATE",
      module: "users",
      entityId: created.id,
      summary: `Created user ${created.email} (${created.isAdmin ? "Staff" : "Customer"})`,
      after: created,
      req,
    });

    return NextResponse.json({ user: created }, { status: 201 });
  } catch {
    return NextResponse.json({ error: "Email already exists" }, { status: 400 });
  }
}
