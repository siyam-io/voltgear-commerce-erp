import React from "react";
import type { Metadata } from "next";
import Image from "next/image";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getPublicSiteConfig } from "@/lib/settings";
import { buildMetadata, cleanText } from "@/lib/seo";
import { buildBlogPostingSchema, buildBreadcrumbSchema } from "@/lib/structured-data";
import { JsonLd } from "@/components/shared/JsonLd";
import { Breadcrumb, Badge } from "@/components/ui";
import { formatDate } from "@/lib/utils";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const post = await prisma.blogPost.findUnique({
    where: { slug },
    select: {
      title: true,
      slug: true,
      excerpt: true,
      coverImage: true,
      tags: true,
      authorName: true,
      isPublished: true,
      publishedAt: true,
      updatedAt: true,
      metaTitle: true,
      metaDescription: true,
      ogImage: true,
    },
  });

  if (!post || !post.isPublished) {
    return buildMetadata({ title: "Article Not Found", path: `/blog/${slug}`, noIndex: true });
  }

  return buildMetadata({
    title: post.metaTitle || post.title,
    description: post.metaDescription || cleanText(post.excerpt, 160),
    keywords: post.tags,
    image: post.ogImage || post.coverImage,
    type: "article",
    publishedTime: post.publishedAt?.toISOString() ?? null,
    modifiedTime: post.updatedAt.toISOString(),
    authors: [post.authorName],
    path: `/blog/${post.slug}`,
  });
}

export default async function BlogPostDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const [siteConfig, post] = await Promise.all([
    getPublicSiteConfig(),
    prisma.blogPost.findUnique({ where: { slug } }),
  ]);

  if (!post || !post.isPublished) notFound();

  const publishedIso = (post.publishedAt || post.createdAt).toISOString();

  const breadcrumbSchema = buildBreadcrumbSchema([
    { name: "Home", url: "/" },
    { name: "Blog", url: "/blog" },
    { name: post.title, url: `/blog/${post.slug}` },
  ]);

  const blogPostingSchema = buildBlogPostingSchema({
    title: post.title,
    slug: post.slug,
    excerpt: post.excerpt,
    content: post.content,
    coverImage: post.coverImage,
    authorName: post.authorName,
    publishedAt: publishedIso,
    updatedAt: post.updatedAt.toISOString(),
    storeName: siteConfig.branding.storeName,
    tags: post.tags,
  });

  return (
    <article className="mx-auto max-w-3xl px-4 py-8 space-y-6">
      <JsonLd data={[breadcrumbSchema, blogPostingSchema]} />

      <Breadcrumb
        items={[
          { label: "Home", href: "/" },
          { label: "Blog", href: "/blog" },
          { label: post.title },
        ]}
      />

      <header className="space-y-3 border-b border-border pb-6">
        <div className="flex flex-wrap items-center gap-2">
          <Badge variant="info">{post.category}</Badge>
          <time dateTime={publishedIso} className="text-xs text-muted">
            {formatDate(post.publishedAt || post.createdAt)}
          </time>
          <span className="text-xs text-muted">• By {post.authorName}</span>
        </div>
        <h1 className="text-2xl font-bold tracking-tight text-primary sm:text-3xl">{post.title}</h1>
        <p className="text-sm text-secondary">{post.excerpt}</p>
      </header>

      {post.coverImage && (
        <div className="relative aspect-[16/9] overflow-hidden rounded-lg border border-border bg-subtle">
          <Image
            src={post.coverImage}
            alt={post.title}
            fill
            priority
            fetchPriority="high"
            sizes="(max-width: 768px) 100vw, 768px"
            className="object-cover"
          />
        </div>
      )}

      <div className="rounded-lg border border-border bg-surface p-6 text-sm leading-relaxed text-primary whitespace-pre-line">
        {post.content}
      </div>

      {post.tags.length > 0 && (
        <div className="flex flex-wrap gap-1.5" aria-label="Article tags">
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
