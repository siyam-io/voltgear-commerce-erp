import React from "react";
import type { Metadata } from "next";
import Link from "next/link";
import Image from "next/image";
import { prisma } from "@/lib/prisma";
import { buildMetadata } from "@/lib/seo";
import { buildBreadcrumbSchema, buildItemListSchema } from "@/lib/structured-data";
import { JsonLd } from "@/components/shared/JsonLd";
import { Breadcrumb, Badge, EmptyState } from "@/components/ui";
import { formatDate } from "@/lib/utils";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  searchParams,
}: {
  searchParams: Promise<{ category?: string; q?: string }>;
}): Promise<Metadata> {
  const { category } = await searchParams;
  return buildMetadata({
    title: category ? `${category} — Hardware Guides & Blog` : "Hardware Guides & Journal",
    description:
      "Charging engineering primers, USB-C PD 3.1 breakdowns, GaN thermal guides, and mobile accessory compatibility articles.",
    path: category ? `/blog?category=${encodeURIComponent(category)}` : "/blog",
  });
}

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

  const breadcrumbSchema = buildBreadcrumbSchema([
    { name: "Home", url: "/" },
    { name: "Blog", url: "/blog" },
  ]);

  const itemListSchema = buildItemListSchema({
    name: "Hardware Guides & Journal",
    url: "/blog",
    items: posts.map((post) => ({
      name: post.title,
      url: `/blog/${post.slug}`,
      image: post.coverImage,
    })),
  });

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 space-y-6">
      <JsonLd data={[breadcrumbSchema, itemListSchema]} />

      <div className="space-y-1.5">
        <Breadcrumb items={[{ label: "Home", href: "/" }, { label: "Blog" }]} />
        <h1 className="text-2xl font-bold tracking-tight text-primary">Hardware Guides &amp; Journal</h1>
        <p className="text-xs text-muted">
          Charging engineering primers, USB-C PD breakdowns, and accessory compatibility guides.
        </p>
      </div>

      {allCategories.length > 0 && (
        <nav aria-label="Filter articles by topic" className="flex flex-wrap gap-2">
          <Link
            href="/blog"
            aria-current={!category ? "page" : undefined}
            className={`rounded-md border px-3 py-1 text-xs font-medium ${
              !category
                ? "border-accent bg-accent text-accent-foreground"
                : "border-border bg-surface text-secondary"
            }`}
          >
            All Guides
          </Link>
          {allCategories.map((c) => (
            <Link
              key={c}
              href={`/blog?category=${encodeURIComponent(c)}`}
              aria-current={category === c ? "page" : undefined}
              className={`rounded-md border px-3 py-1 text-xs font-medium ${
                category === c
                  ? "border-accent bg-accent text-accent-foreground"
                  : "border-border bg-surface text-secondary"
              }`}
            >
              {c}
            </Link>
          ))}
        </nav>
      )}

      {posts.length === 0 ? (
        <EmptyState title="No articles published yet" />
      ) : (
        <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
          {posts.map((post) => {
            const imgSrc =
              post.coverImage || `/api/placeholder?title=${encodeURIComponent(post.title)}`;
            return (
              <article
                key={post.id}
                className="group flex flex-col overflow-hidden rounded-lg border border-border bg-surface hover:border-border-strong transition-colors"
              >
                <Link
                  href={`/blog/${post.slug}`}
                  className="relative block aspect-[16/9] bg-subtle overflow-hidden"
                >
                  <Image
                    src={imgSrc}
                    alt={post.title}
                    fill
                    loading="lazy"
                    unoptimized={!post.coverImage}
                    sizes="(max-width: 768px) 100vw, 33vw"
                    className="object-cover group-hover:scale-[1.02] transition-transform"
                  />
                </Link>
                <div className="p-4 flex-1 flex flex-col space-y-2">
                  <div className="flex items-center justify-between text-[11px] text-muted">
                    <Badge variant="neutral">{post.category}</Badge>
                    <time dateTime={(post.publishedAt || post.createdAt).toISOString()}>
                      {formatDate(post.publishedAt || post.createdAt)}
                    </time>
                  </div>
                  <h2 className="text-base font-semibold text-primary">
                    <Link href={`/blog/${post.slug}`} className="group-hover:underline">
                      {post.title}
                    </Link>
                  </h2>
                  <p className="text-xs text-secondary line-clamp-3">{post.excerpt}</p>
                  <div className="pt-2 mt-auto text-[11px] text-muted">By {post.authorName}</div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
