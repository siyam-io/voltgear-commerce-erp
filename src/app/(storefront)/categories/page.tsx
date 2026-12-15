import React from "react";
import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { Breadcrumb } from "@/components/ui/Breadcrumb";

export const dynamic = "force-dynamic";

export default async function CategoriesDirectoryPage() {
  const categories = await prisma.category.findMany({
    where: { isActive: true },
    orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
    include: {
      parent: { select: { name: true } },
      _count: { select: { products: true } },
    },
  });

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 space-y-6">
      <div className="space-y-1.5">
        <Breadcrumb items={[{ label: "Home", href: "/" }, { label: "Categories" }]} />
        <h1 className="text-2xl font-bold tracking-tight text-primary">Hardware Categories</h1>
        <p className="text-xs text-muted">Browse all mobile power, charging, audio, and connectivity categories.</p>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {categories.map((cat) => (
          <Link
            key={cat.id}
            href={`/categories/${cat.slug}`}
            className="group overflow-hidden rounded-lg border border-border bg-surface hover:border-border-strong transition-colors"
          >
            <div className="aspect-[16/9] bg-subtle overflow-hidden">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={cat.image || `/api/placeholder?title=${encodeURIComponent(cat.name)}`}
                alt={cat.name}
                className="h-full w-full object-cover group-hover:scale-[1.02] transition-transform"
              />
            </div>
            <div className="p-4">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-semibold text-primary">{cat.name}</h2>
                <span className="font-mono text-xs text-muted tabular-nums">
                  {cat._count.products} products
                </span>
              </div>
              {cat.parent && (
                <div className="text-[11px] text-muted mt-0.5">Subcategory of {cat.parent.name}</div>
              )}
              {cat.description && (
                <p className="mt-1.5 text-xs text-secondary line-clamp-2">{cat.description}</p>
              )}
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}
