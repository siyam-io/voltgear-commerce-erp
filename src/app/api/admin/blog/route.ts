import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requirePermission } from "@/lib/rbac";
import { logAudit } from "@/lib/audit";
import { CACHE_TAGS, revalidateStorefrontTags } from "@/lib/cache";
import { slugify } from "@/lib/utils";

const blogSchema = z.object({
  title: z.string().min(3),
  slug: z.string().optional(),
  coverImage: z.string().optional().nullable(),
  category: z.string().min(2),
  excerpt: z.string().min(5),
  content: z.string().min(10),
  tags: z.array(z.string()).default([]),
  isPublished: z.boolean().default(false),
  metaTitle: z.string().optional().nullable(),
  metaDescription: z.string().optional().nullable(),
  ogImage: z.string().optional().nullable(),
});

export async function GET() {
  const auth = await requirePermission("blog", "read");
  if ("error" in auth) return auth.error;

  const posts = await prisma.blogPost.findMany({ orderBy: { createdAt: "desc" } });
  return NextResponse.json({ posts });
}

export async function POST(req: NextRequest) {
  const auth = await requirePermission("blog", "create");
  if ("error" in auth) return auth.error;

  try {
    const body = await req.json();
    const parsed = blogSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Invalid post" }, { status: 400 });
    }
    const d = parsed.data;
    const created = await prisma.blogPost.create({
      data: {
        title: d.title,
        slug: d.slug?.trim() ? slugify(d.slug) : slugify(d.title),
        coverImage: d.coverImage || null,
        category: d.category,
        excerpt: d.excerpt,
        content: d.content,
        tags: d.tags,
        authorName: auth.user.name,
        authorId: auth.user.id,
        isPublished: d.isPublished,
        publishedAt: d.isPublished ? new Date() : null,
        metaTitle: d.metaTitle || null,
        metaDescription: d.metaDescription || null,
        ogImage: d.ogImage || null,
      },
    });

    await logAudit({
      actorId: auth.user.id,
      actorName: auth.user.name,
      actorEmail: auth.user.email,
      action: "CREATE",
      module: "blog",
      entityId: created.id,
      summary: `Created blog post "${created.title}"`,
      after: { id: created.id, title: created.title, isPublished: created.isPublished },
      req,
    });

    revalidateStorefrontTags([CACHE_TAGS.blogs], "storefront:");
    return NextResponse.json({ post: created }, { status: 201 });
  } catch {
    return NextResponse.json({ error: "Failed to create post (slug may exist)" }, { status: 400 });
  }
}
