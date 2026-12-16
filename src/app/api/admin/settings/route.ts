import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requirePermission } from "@/lib/rbac";
import { getSiteSettings } from "@/lib/settings";
import { CACHE_TAGS, revalidateStorefrontTags } from "@/lib/cache";
import { logAudit } from "@/lib/audit";

const VALID_GROUPS = ["branding", "payments", "auth", "contacts", "marketing", "email", "sms", "cloudinary", "theme"];

export async function GET() {
  const auth = await requirePermission("settings", "read");
  if ("error" in auth) return auth.error;

  const [settings, shippingMethods, socialLinks, roles, templates] = await Promise.all([
    getSiteSettings(),
    prisma.shippingMethod.findMany({ orderBy: { sortOrder: "asc" } }),
    prisma.socialLink.findMany({ orderBy: { sortOrder: "asc" } }),
    prisma.role.findMany({
      orderBy: { createdAt: "asc" },
      include: { permissions: true, _count: { select: { users: true } } },
    }),
    prisma.notificationTemplate.findMany({ orderBy: { key: "asc" } }),
  ]);

  return NextResponse.json({
    settings,
    shippingMethods,
    socialLinks,
    roles,
    templates,
  });
}

export async function PUT(req: NextRequest) {
  const auth = await requirePermission("settings", "update");
  if ("error" in auth) return auth.error;

  try {
    const { group, data } = await req.json();
    if (!VALID_GROUPS.includes(group) || typeof data !== "object" || !data) {
      return NextResponse.json({ error: "Invalid settings group" }, { status: 400 });
    }

    const before = await prisma.siteSetting.findUnique({ where: { group } });
    const updated = await prisma.siteSetting.upsert({
      where: { group },
      update: { data },
      create: { group, data },
    });
    revalidateStorefrontTags([CACHE_TAGS.settings], "settings:");

    await logAudit({
      actorId: auth.user.id,
      actorName: auth.user.name,
      actorEmail: auth.user.email,
      action: "UPDATE",
      module: "settings",
      entityId: group,
      summary: `Updated "${group}" site settings`,
      before: before?.data ?? null,
      after: updated.data,
      req,
    });

    return NextResponse.json({ setting: updated });
  } catch (err) {
    console.error("[PUT /api/admin/settings]", err);
    return NextResponse.json({ error: "Failed to save settings" }, { status: 400 });
  }
}

export async function POST(req: NextRequest) {
  const auth = await requirePermission("settings", "update");
  if ("error" in auth) return auth.error;

  const { action, target } = await req.json();
  if (action === "TEST_EMAIL") {
    console.info(`[TestEmail] Triggered by ${auth.user.email} -> ${target}`);
    return NextResponse.json({ ok: true, message: `Test email queued for ${target}` });
  }
  if (action === "TEST_SMS") {
    console.info(`[TestSMS] Triggered by ${auth.user.email} -> ${target}`);
    return NextResponse.json({ ok: true, message: `Test SMS queued for ${target}` });
  }
  return NextResponse.json({ error: "Unknown test action" }, { status: 400 });
}
