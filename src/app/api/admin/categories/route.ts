import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requirePermission } from "@/lib/rbac";
import { logAudit } from "@/lib/audit";
import { CACHE_TAGS, revalidateStorefrontTags } from "@/lib/cache";
import { slugify } from "@/lib/utils";

const categorySchema = z.object({
  name: z.string().min(2).max(120),
  slug: z.string().optional(),
  description: z.string().optional().nullable(),
  image: z.string().optional().nullable(),
  parentId: z.string().optional().nullable(),
  sortOrder: z.number().int().default(0),
  isActive: z.boolean().default(true),
  seoTitle: z.string().optional().nullable(),
  seoDescription: z.string().optional().nullable(),
  metaTitle: z.string().optional().nullable(),
  metaDescription: z.string().optional().nullable(),
  ogImage: z.string().optional().nullable(),
});

export async function GET() {
  const auth = await requirePermission("categories", "read");
  if ("error" in auth) return auth.error;

  const categories = await prisma.category.findMany({
    orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
    include: {
      parent: { select: { id: true, name: true } },
      _count: { select: { products: true, children: true } },
    },
  });

  return NextResponse.json({ categories });
}

export async function POST(req: NextRequest) {
  const auth = await requirePermission("categories", "create");
  if ("error" in auth) return auth.error;

  try {
    const body = await req.json();
    const parsed = categorySchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Invalid category" }, { status: 400 });
    }

    const slug = parsed.data.slug?.trim() ? slugify(parsed.data.slug) : slugify(parsed.data.name);
    const created = await prisma.category.create({
      data: {
        name: parsed.data.name.trim(),
        slug,
        description: parsed.data.description || null,
        image: parsed.data.image || null,
        parentId: parsed.data.parentId || null,
        sortOrder: parsed.data.sortOrder,
        isActive: parsed.data.isActive,
        seoTitle: parsed.data.metaTitle || parsed.data.seoTitle || null,
        seoDescription: parsed.data.metaDescription || parsed.data.seoDescription || null,
        metaTitle: parsed.data.metaTitle || parsed.data.seoTitle || null,
        metaDescription: parsed.data.metaDescription || parsed.data.seoDescription || null,
        ogImage: parsed.data.ogImage || null,
      },
    });

    await logAudit({
      actorId: auth.user.id,
      actorName: auth.user.name,
      actorEmail: auth.user.email,
      action: "CREATE",
      module: "categories",
      entityId: created.id,
      summary: `Created category "${created.name}"`,
      after: created,
      req,
    });

    revalidateStorefrontTags([CACHE_TAGS.categories, CACHE_TAGS.products], "storefront:");
    return NextResponse.json({ category: created }, { status: 201 });
  } catch (err) {
    console.error("[POST /api/admin/categories]", err);
    return NextResponse.json({ error: "Failed to create category (slug may already exist)" }, { status: 400 });
  }
}
