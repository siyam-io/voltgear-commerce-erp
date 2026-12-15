import React from "react";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { Breadcrumb, Badge } from "@/components/ui";
import { formatDate } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function BlogPostDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const post = await prisma.blogPost.findUnique({ where: { slug } });
  if (!post || !post.isPublished) notFound();

  return (
    <article className="mx-auto max-w-3xl px-4 py-8 space-y-6">
      <Breadcrumb
        items={[
          { label: "Home", href: "/" },
          { label: "Blog", href: "/blog" },
          { label: post.title },
        ]}
      />

      <header className="space-y-3 border-b border-border pb-6">
        <div className="flex items-center gap-2">
          <Badge variant="info">{post.category}</Badge>
          <span className="text-xs text-muted">{formatDate(post.publishedAt || post.createdAt)}</span>
          <span className="text-xs text-muted">• By {post.authorName}</span>
        </div>
        <h1 className="text-2xl font-bold tracking-tight text-primary sm:text-3xl">{post.title}</h1>
        <p className="text-sm text-secondary">{post.excerpt}</p>
      </header>

      {post.coverImage && (
        <div className="aspect-[16/9] overflow-hidden rounded-lg border border-border bg-subtle">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={post.coverImage} alt={post.title} className="h-full w-full object-cover" />
        </div>
      )}

      <div className="rounded-lg border border-border bg-surface p-6 text-sm leading-relaxed text-primary whitespace-pre-line">
        {post.content}
      </div>

      {post.tags.length > 0 && (
        <div className="flex flex-wrap gap-1.5">
          {post.tags.map((t) => (
            <Badge key={t} variant="neutral">
              #{t}
            </Badge>
          ))}
        </div>
      )}
    </article>
  );
}
