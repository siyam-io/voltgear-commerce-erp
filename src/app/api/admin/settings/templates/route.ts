import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requirePermission } from "@/lib/rbac";

const schema = z.object({
  id: z.string().optional(),
  channel: z.enum(["EMAIL", "SMS"]),
  key: z.string().min(2),
  name: z.string().min(2),
  subject: z.string().optional().nullable(),
  body: z.string().min(2),
  isActive: z.boolean().default(true),
});

export async function POST(req: NextRequest) {
  const auth = await requirePermission("settings", "create");
  if ("error" in auth) return auth.error;

  const parsed = schema.safeParse(await req.json());
  if (!parsed.success) return NextResponse.json({ error: "Invalid template" }, { status: 400 });

  const created = await prisma.notificationTemplate.create({
    data: {
      channel: parsed.data.channel,
      key: parsed.data.key,
      name: parsed.data.name,
      subject: parsed.data.subject || null,
      body: parsed.data.body,
      isActive: parsed.data.isActive,
    },
  });
  return NextResponse.json({ template: created }, { status: 201 });
}

export async function PATCH(req: NextRequest) {
  const auth = await requirePermission("settings", "update");
  if ("error" in auth) return auth.error;

  const parsed = schema.safeParse(await req.json());
  if (!parsed.success || !parsed.data.id) return NextResponse.json({ error: "Invalid template" }, { status: 400 });

  const { id, ...rest } = parsed.data;
  const updated = await prisma.notificationTemplate.update({
    where: { id },
    data: { ...rest, subject: rest.subject || null },
  });
  return NextResponse.json({ template: updated });
}

export async function DELETE(req: NextRequest) {
  const auth = await requirePermission("settings", "delete");
  if ("error" in auth) return auth.error;

  const id = new URL(req.url).searchParams.get("id");
  if (!id) return NextResponse.json({ error: "Missing id" }, { status: 400 });
  await prisma.notificationTemplate.delete({ where: { id } });
  return NextResponse.json({ ok: true });
}
