import React from "react";
import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { Breadcrumb, Badge, EmptyState } from "@/components/ui";
import { formatDate } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function BlogListingPage({
  searchParams,
}: {
  searchParams: Promise<{ category?: string; q?: string }>;
}) {
  const { category, q } = await searchParams;

  const posts = await prisma.blogPost.findMany({
    where: {
      isPublished: true,
      ...(category ? { category } : {}),
      ...(q
        ? {
            OR: [
              { title: { contains: q, mode: "insensitive" } },
              { excerpt: { contains: q, mode: "insensitive" } },
            ],
          }
        : {}),
    },
    orderBy: { publishedAt: "desc" },
  });

  const allCategories = Array.from(new Set(posts.map((p) => p.category)));

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 space-y-6">
      <div className="space-y-1.5">
        <Breadcrumb items={[{ label: "Home", href: "/" }, { label: "Blog" }]} />
        <h1 className="text-2xl font-bold tracking-tight text-primary">Hardware Guides & Journal</h1>
        <p className="text-xs text-muted">
          Charging engineering primers, USB-C PD breakdowns, and accessory compatibility guides.
        </p>
      </div>

      {allCategories.length > 0 && (
        <div className="flex flex-wrap gap-2">
          <Link
            href="/blog"
            className={`rounded-md border px-3 py-1 text-xs font-medium ${
              !category ? "border-accent bg-accent text-accent-foreground" : "border-border bg-surface text-secondary"
            }`}
          >
            All Guides
          </Link>
          {allCategories.map((c) => (
            <Link
              key={c}
              href={`/blog?category=${encodeURIComponent(c)}`}
              className={`rounded-md border px-3 py-1 text-xs font-medium ${
                category === c
                  ? "border-accent bg-accent text-accent-foreground"
                  : "border-border bg-surface text-secondary"
              }`}
            >
              {c}
            </Link>
          ))}
        </div>
      )}

      {posts.length === 0 ? (
        <EmptyState title="No articles published yet" />
      ) : (
        <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
          {posts.map((post) => (
            <Link
              key={post.id}
              href={`/blog/${post.slug}`}
              className="group flex flex-col overflow-hidden rounded-lg border border-border bg-surface hover:border-border-strong transition-colors"
            >
              <div className="aspect-[16/9] bg-subtle overflow-hidden">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={post.coverImage || `/api/placeholder?title=${encodeURIComponent(post.title)}`}
                  alt={post.title}
                  className="h-full w-full object-cover"
                />
              </div>
              <div className="p-4 flex-1 flex flex-col space-y-2">
                <div className="flex items-center justify-between text-[11px] text-muted">
                  <Badge variant="neutral">{post.category}</Badge>
                  <span>{formatDate(post.publishedAt || post.createdAt)}</span>
                </div>
                <h2 className="text-base font-semibold text-primary group-hover:underline">
                  {post.title}
                </h2>
                <p className="text-xs text-secondary line-clamp-3">{post.excerpt}</p>
                <div className="pt-2 mt-auto text-[11px] text-muted">By {post.authorName}</div>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
