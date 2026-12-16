import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requirePermission } from "@/lib/rbac";
import { logAudit } from "@/lib/audit";
import { CACHE_TAGS, revalidateStorefrontTags } from "@/lib/cache";

const schema = z.object({
  id: z.string().optional(),
  platform: z.string().min(1),
  url: z.string().url(),
  sortOrder: z.number().int().default(0),
  isActive: z.boolean().default(true),
});

export async function POST(req: NextRequest) {
  const auth = await requirePermission("settings", "create");
  if ("error" in auth) return auth.error;

  const parsed = schema.safeParse(await req.json());
  if (!parsed.success) return NextResponse.json({ error: "Invalid social link" }, { status: 400 });

  const created = await prisma.socialLink.create({
    data: {
      platform: parsed.data.platform,
      url: parsed.data.url,
      sortOrder: parsed.data.sortOrder,
      isActive: parsed.data.isActive,
    },
  });

  await logAudit({
    actorId: auth.user.id,
    actorName: auth.user.name,
    actorEmail: auth.user.email,
    action: "CREATE",
    module: "settings",
    entityId: created.id,
    summary: `Added social link ${created.platform}`,
    after: created,
    req,
  });

  revalidateStorefrontTags([CACHE_TAGS.settings], "settings:");
  return NextResponse.json({ socialLink: created }, { status: 201 });
}

export async function PATCH(req: NextRequest) {
  const auth = await requirePermission("settings", "update");
  if ("error" in auth) return auth.error;

  const parsed = schema.safeParse(await req.json());
  if (!parsed.success || !parsed.data.id) return NextResponse.json({ error: "Invalid data" }, { status: 400 });

  const { id, ...rest } = parsed.data;
  const updated = await prisma.socialLink.update({ where: { id }, data: rest });
  revalidateStorefrontTags([CACHE_TAGS.settings], "settings:");
  return NextResponse.json({ socialLink: updated });
}

export async function DELETE(req: NextRequest) {
  const auth = await requirePermission("settings", "delete");
  if ("error" in auth) return auth.error;

  const id = new URL(req.url).searchParams.get("id");
  if (!id) return NextResponse.json({ error: "Missing id" }, { status: 400 });

  await prisma.socialLink.delete({ where: { id } });
  revalidateStorefrontTags([CACHE_TAGS.settings], "settings:");
  return NextResponse.json({ ok: true });
}
