import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requirePermission } from "@/lib/rbac";
import { logAudit } from "@/lib/audit";
import { CACHE_TAGS, revalidateStorefrontTags } from "@/lib/cache";
import { slugify } from "@/lib/utils";

const updateSchema = z.object({
  name: z.string().min(2).max(120).optional(),
  slug: z.string().optional(),
  description: z.string().optional().nullable(),
  image: z.string().optional().nullable(),
  parentId: z.string().optional().nullable(),
  sortOrder: z.number().int().optional(),
  isActive: z.boolean().optional(),
  seoTitle: z.string().optional().nullable(),
  seoDescription: z.string().optional().nullable(),
  metaTitle: z.string().optional().nullable(),
  metaDescription: z.string().optional().nullable(),
  ogImage: z.string().optional().nullable(),
});

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const auth = await requirePermission("categories", "update");
  if ("error" in auth) return auth.error;

  const { id } = await params;
  const before = await prisma.category.findUnique({ where: { id } });
  if (!before) return NextResponse.json({ error: "Category not found" }, { status: 404 });

  try {
    const body = await req.json();
    const parsed = updateSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Invalid data" }, { status: 400 });
    }

    const updated = await prisma.category.update({
      where: { id },
      data: {
        ...parsed.data,
        slug: parsed.data.slug ? slugify(parsed.data.slug) : undefined,
        parentId: parsed.data.parentId === "" ? null : parsed.data.parentId,
      },
    });

    await logAudit({
      actorId: auth.user.id,
      actorName: auth.user.name,
      actorEmail: auth.user.email,
      action: "UPDATE",
      module: "categories",
      entityId: id,
      summary: `Updated category "${updated.name}"`,
      before,
      after: updated,
      req,
    });

    revalidateStorefrontTags([CACHE_TAGS.categories, CACHE_TAGS.products], "storefront:");
    return NextResponse.json({ category: updated });
  } catch (err) {
    console.error("[PATCH /api/admin/categories/:id]", err);
    return NextResponse.json({ error: "Failed to update category" }, { status: 400 });
  }
}

export async function DELETE(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const auth = await requirePermission("categories", "delete");
  if ("error" in auth) return auth.error;

  const { id } = await params;
  const before = await prisma.category.findUnique({
    where: { id },
    include: { _count: { select: { products: true } } },
  });
  if (!before) return NextResponse.json({ error: "Category not found" }, { status: 404 });
  if (before._count.products > 0) {
    return NextResponse.json(
      { error: "Reassign or remove products in this category before deleting" },
      { status: 409 }
    );
  }

  await prisma.category.delete({ where: { id } });
  await logAudit({
    actorId: auth.user.id,
    actorName: auth.user.name,
    actorEmail: auth.user.email,
    action: "DELETE",
    module: "categories",
    entityId: id,
    summary: `Deleted category "${before.name}"`,
    before,
    req,
  });

  revalidateStorefrontTags([CACHE_TAGS.categories, CACHE_TAGS.products], "storefront:");
  return NextResponse.json({ ok: true });
}
