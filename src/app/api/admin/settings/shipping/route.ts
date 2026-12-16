import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requirePermission } from "@/lib/rbac";
import { logAudit } from "@/lib/audit";
import { CACHE_TAGS, revalidateStorefrontTags } from "@/lib/cache";

const schema = z.object({
  id: z.string().optional(),
  name: z.string().min(2),
  zone: z.string().min(2),
  baseFee: z.number().nonnegative(),
  freeThreshold: z.number().nonnegative().optional().nullable(),
  estimatedDays: z.string().min(1),
  isActive: z.boolean().default(true),
  sortOrder: z.number().int().default(0),
});

export async function POST(req: NextRequest) {
  const auth = await requirePermission("settings", "create");
  if ("error" in auth) return auth.error;

  const parsed = schema.safeParse(await req.json());
  if (!parsed.success) return NextResponse.json({ error: "Invalid shipping method" }, { status: 400 });

  const created = await prisma.shippingMethod.create({
    data: {
      name: parsed.data.name,
      zone: parsed.data.zone,
      baseFee: parsed.data.baseFee,
      freeThreshold: parsed.data.freeThreshold ?? null,
      estimatedDays: parsed.data.estimatedDays,
      isActive: parsed.data.isActive,
      sortOrder: parsed.data.sortOrder,
    },
  });

  await logAudit({
    actorId: auth.user.id,
    actorName: auth.user.name,
    actorEmail: auth.user.email,
    action: "CREATE",
    module: "settings",
    entityId: created.id,
    summary: `Added shipping method "${created.name}"`,
    after: created,
    req,
  });

  revalidateStorefrontTags([CACHE_TAGS.settings], "settings:");
  return NextResponse.json({ shippingMethod: created }, { status: 201 });
}

export async function PATCH(req: NextRequest) {
  const auth = await requirePermission("settings", "update");
  if ("error" in auth) return auth.error;

  const parsed = schema.safeParse(await req.json());
  if (!parsed.success || !parsed.data.id) {
    return NextResponse.json({ error: "Invalid shipping method" }, { status: 400 });
  }

  const { id, ...rest } = parsed.data;
  const updated = await prisma.shippingMethod.update({
    where: { id },
    data: { ...rest, freeThreshold: rest.freeThreshold ?? null },
  });

  await logAudit({
    actorId: auth.user.id,
    actorName: auth.user.name,
    actorEmail: auth.user.email,
    action: "UPDATE",
    module: "settings",
    entityId: id,
    summary: `Updated shipping method "${updated.name}"`,
    after: updated,
    req,
  });

  revalidateStorefrontTags([CACHE_TAGS.settings], "settings:");
  return NextResponse.json({ shippingMethod: updated });
}

export async function DELETE(req: NextRequest) {
  const auth = await requirePermission("settings", "delete");
  if ("error" in auth) return auth.error;

  const id = new URL(req.url).searchParams.get("id");
  if (!id) return NextResponse.json({ error: "Missing id" }, { status: 400 });

  const before = await prisma.shippingMethod.delete({ where: { id } });
  await logAudit({
    actorId: auth.user.id,
    actorName: auth.user.name,
    actorEmail: auth.user.email,
    action: "DELETE",
    module: "settings",
    entityId: id,
    summary: `Deleted shipping method "${before.name}"`,
    before,
    req,
  });

  revalidateStorefrontTags([CACHE_TAGS.settings], "settings:");
  return NextResponse.json({ ok: true });
}
