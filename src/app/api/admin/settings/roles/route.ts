import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requirePermission } from "@/lib/rbac";
import { logAudit } from "@/lib/audit";
import { slugify } from "@/lib/utils";

const roleSchema = z.object({
  id: z.string().optional(),
  name: z.string().min(2),
  description: z.string().optional().nullable(),
  permissions: z.array(
    z.object({
      module: z.string(),
      canRead: z.boolean(),
      canCreate: z.boolean(),
      canUpdate: z.boolean(),
      canDelete: z.boolean(),
    })
  ),
});

export async function POST(req: NextRequest) {
  const auth = await requirePermission("settings", "create");
  if ("error" in auth) return auth.error;

  const parsed = roleSchema.safeParse(await req.json());
  if (!parsed.success) return NextResponse.json({ error: "Invalid role data" }, { status: 400 });

  const d = parsed.data;
  const created = await prisma.role.create({
    data: {
      name: d.name.trim(),
      slug: slugify(d.name),
      description: d.description || null,
      permissions: {
        create: d.permissions,
      },
    },
    include: { permissions: true },
  });

  await logAudit({
    actorId: auth.user.id,
    actorName: auth.user.name,
    actorEmail: auth.user.email,
    action: "CREATE",
    module: "settings",
    entityId: created.id,
    summary: `Created RBAC role "${created.name}"`,
    after: created,
    req,
  });

  return NextResponse.json({ role: created }, { status: 201 });
}

export async function PATCH(req: NextRequest) {
  const auth = await requirePermission("settings", "update");
  if ("error" in auth) return auth.error;

  const parsed = roleSchema.safeParse(await req.json());
  if (!parsed.success || !parsed.data.id) return NextResponse.json({ error: "Invalid role data" }, { status: 400 });

  const d = parsed.data;
  const updated = await prisma.$transaction(async (tx) => {
    await tx.role.update({
      where: { id: d.id },
      data: { name: d.name.trim(), description: d.description || null },
    });
    for (const p of d.permissions) {
      await tx.permission.upsert({
        where: { roleId_module: { roleId: d.id!, module: p.module } },
        update: {
          canRead: p.canRead,
          canCreate: p.canCreate,
          canUpdate: p.canUpdate,
          canDelete: p.canDelete,
        },
        create: {
          roleId: d.id!,
          module: p.module,
          canRead: p.canRead,
          canCreate: p.canCreate,
          canUpdate: p.canUpdate,
          canDelete: p.canDelete,
        },
      });
    }
    return tx.role.findUnique({ where: { id: d.id }, include: { permissions: true } });
  }, { maxWait: 10000, timeout: 25000 });

  await logAudit({
    actorId: auth.user.id,
    actorName: auth.user.name,
    actorEmail: auth.user.email,
    action: "UPDATE",
    module: "settings",
    entityId: d.id,
    summary: `Updated RBAC permissions for role "${updated?.name}"`,
    after: updated,
    req,
  });

  return NextResponse.json({ role: updated });
}

export async function DELETE(req: NextRequest) {
  const auth = await requirePermission("settings", "delete");
  if ("error" in auth) return auth.error;

  const id = new URL(req.url).searchParams.get("id");
  if (!id) return NextResponse.json({ error: "Missing id" }, { status: 400 });

  const role = await prisma.role.findUnique({ where: { id } });
  if (!role) return NextResponse.json({ error: "Role not found" }, { status: 404 });
  if (role.isSystem) {
    return NextResponse.json({ error: "System role cannot be deleted" }, { status: 400 });
  }

  await prisma.role.delete({ where: { id } });
  return NextResponse.json({ ok: true });
}
