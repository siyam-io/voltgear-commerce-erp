import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requirePermission } from "@/lib/rbac";
import { logAudit } from "@/lib/audit";
import { CACHE_TAGS, revalidateStorefrontTags } from "@/lib/cache";

const patchReviewSchema = z.object({
  status: z.enum(["PENDING", "APPROVED", "HIDDEN"]).optional(),
  title: z.string().min(2).optional(),
  comment: z.string().min(2).optional(),
  rating: z.number().int().min(1).max(5).optional(),
  adminReply: z.string().optional().nullable(),
});

export async function GET() {
  const auth = await requirePermission("reviews", "read");
  if ("error" in auth) return auth.error;

  const reviews = await prisma.review.findMany({
    orderBy: { createdAt: "desc" },
    include: {
      product: { select: { id: true, title: true, slug: true } },
    },
  });

  return NextResponse.json({ reviews });
}

export async function PATCH(req: NextRequest) {
  const auth = await requirePermission("reviews", "update");
  if ("error" in auth) return auth.error;

  try {
    const body = await req.json();
    const { id, ...rest } = body;
    if (!id) return NextResponse.json({ error: "Review id required" }, { status: 400 });

    const before = await prisma.review.findUnique({ where: { id } });
    if (!before) return NextResponse.json({ error: "Review not found" }, { status: 404 });

    const parsed = patchReviewSchema.safeParse(rest);
    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Invalid data" }, { status: 400 });
    }

    const updated = await prisma.review.update({
      where: { id },
      data: {
        ...parsed.data,
        adminRepliedAt: parsed.data.adminReply ? new Date() : before.adminRepliedAt,
      },
    });

    await logAudit({
      actorId: auth.user.id,
      actorName: auth.user.name,
      actorEmail: auth.user.email,
      action: "UPDATE",
      module: "reviews",
      entityId: id,
      summary: `Moderated review by ${before.reviewerName} (status: ${updated.status})`,
      before,
      after: updated,
      req,
    });

    revalidateStorefrontTags([CACHE_TAGS.products], "storefront:");
    return NextResponse.json({ review: updated });
  } catch {
    return NextResponse.json({ error: "Failed to update review" }, { status: 400 });
  }
}

export async function DELETE(req: NextRequest) {
  const auth = await requirePermission("reviews", "delete");
  if ("error" in auth) return auth.error;

  const { searchParams } = new URL(req.url);
  const id = searchParams.get("id");
  if (!id) return NextResponse.json({ error: "Review id required" }, { status: 400 });

  const before = await prisma.review.findUnique({ where: { id } });
  if (!before) return NextResponse.json({ error: "Review not found" }, { status: 404 });

  await prisma.review.delete({ where: { id } });
  await logAudit({
    actorId: auth.user.id,
    actorName: auth.user.name,
    actorEmail: auth.user.email,
    action: "DELETE",
    module: "reviews",
    entityId: id,
    summary: `Deleted review by ${before.reviewerName}`,
    before,
    req,
  });

  revalidateStorefrontTags([CACHE_TAGS.products], "storefront:");
  return NextResponse.json({ ok: true });
}
