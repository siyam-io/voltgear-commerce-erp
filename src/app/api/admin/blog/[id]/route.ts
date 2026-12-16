import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requirePermission } from "@/lib/rbac";
import { logAudit } from "@/lib/audit";
import { CACHE_TAGS, revalidateStorefrontTags } from "@/lib/cache";
import { slugify } from "@/lib/utils";

const patchSchema = z.object({
  title: z.string().min(3).optional(),
  slug: z.string().optional(),
  coverImage: z.string().optional().nullable(),
  category: z.string().optional(),
  excerpt: z.string().optional(),
  content: z.string().optional(),
  tags: z.array(z.string()).optional(),
  isPublished: z.boolean().optional(),
  metaTitle: z.string().optional().nullable(),
  metaDescription: z.string().optional().nullable(),
  ogImage: z.string().optional().nullable(),
});

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const auth = await requirePermission("blog", "update");
  if ("error" in auth) return auth.error;

  const { id } = await params;
  const before = await prisma.blogPost.findUnique({ where: { id } });
  if (!before) return NextResponse.json({ error: "Post not found" }, { status: 404 });

  try {
    const body = await req.json();
    const parsed = patchSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Invalid input" }, { status: 400 });
    }
    const d = parsed.data;
    const updated = await prisma.blogPost.update({
      where: { id },
      data: {
        ...d,
        slug: d.slug ? slugify(d.slug) : undefined,
        publishedAt:
          d.isPublished === true && !before.publishedAt ? new Date() : before.publishedAt,
      },
    });

    await logAudit({
      actorId: auth.user.id,
      actorName: auth.user.name,
      actorEmail: auth.user.email,
      action: "UPDATE",
      module: "blog",
      entityId: id,
      summary: `Updated blog post "${updated.title}"`,
      before: { title: before.title, isPublished: before.isPublished },
      after: { title: updated.title, isPublished: updated.isPublished },
      req,
    });

    revalidateStorefrontTags([CACHE_TAGS.blogs], "storefront:");
    return NextResponse.json({ post: updated });
  } catch {
    return NextResponse.json({ error: "Failed to update post" }, { status: 400 });
  }
}

export async function DELETE(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const auth = await requirePermission("blog", "delete");
  if ("error" in auth) return auth.error;

  const { id } = await params;
  const before = await prisma.blogPost.findUnique({ where: { id } });
  if (!before) return NextResponse.json({ error: "Post not found" }, { status: 404 });

  await prisma.blogPost.delete({ where: { id } });
  await logAudit({
    actorId: auth.user.id,
    actorName: auth.user.name,
    actorEmail: auth.user.email,
    action: "DELETE",
    module: "blog",
    entityId: id,
    summary: `Deleted blog post "${before.title}"`,
    before: { id: before.id, title: before.title },
    req,
  });

  revalidateStorefrontTags([CACHE_TAGS.blogs], "storefront:");
  return NextResponse.json({ ok: true });
}
