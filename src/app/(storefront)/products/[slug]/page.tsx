import React from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getPublicSiteConfig } from "@/lib/settings";
import { buildMetadata, cleanText } from "@/lib/seo";
import { buildBreadcrumbSchema, buildProductSchema } from "@/lib/structured-data";
import { JsonLd } from "@/components/shared/JsonLd";
import { Breadcrumb } from "@/components/ui/Breadcrumb";
import { ProductCard } from "@/components/shared/ProductCard";
import { ProductDetailClient } from "@/components/storefront/ProductDetailClient";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const product = await prisma.product.findUnique({
    where: { slug },
    select: {
      title: true,
      slug: true,
      shortDescription: true,
      description: true,
      images: true,
      tags: true,
      metaTitle: true,
      metaDescription: true,
      ogImage: true,
      brand: { select: { name: true } },
      category: { select: { name: true } },
    },
  });

  if (!product) {
    return buildMetadata({ title: "Product Not Found", path: `/products/${slug}`, noIndex: true });
  }

  return buildMetadata({
    title: product.metaTitle || product.title,
    description:
      product.metaDescription ||
      cleanText(product.shortDescription || product.description, 160),
    keywords: [
      product.title,
      ...(product.brand?.name ? [product.brand.name] : []),
      product.category.name,
      ...product.tags,
    ],
    image: product.ogImage || product.images[0] || null,
    path: `/products/${product.slug}`,
  });
}

export default async function ProductDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const now = new Date();

  const [siteConfig, product] = await Promise.all([
    getPublicSiteConfig(),
    prisma.product.findUnique({
      where: { slug },
      include: {
        brand: { select: { name: true } },
        category: { select: { id: true, name: true, slug: true } },
        variants: { where: { isActive: true }, orderBy: { price: "asc" } },
        flashSaleItems: {
          where: { flashSale: { isActive: true, startAt: { lte: now }, endAt: { gte: now } } },
        },
        reviews: {
          where: { status: "APPROVED" },
          orderBy: { createdAt: "desc" },
        },
      },
    }),
  ]);

  if (!product) notFound();

  const related = await prisma.product.findMany({
    where: { isActive: true, categoryId: product.categoryId, id: { not: product.id } },
    take: 4,
    include: {
      brand: { select: { name: true } },
      category: { select: { name: true } },
      variants: { where: { isActive: true }, orderBy: { price: "asc" } },
    },
  });

  const specs = Array.isArray(product.specs)
    ? (product.specs as Array<{ key: string; value: string }>)
    : [];

  const totalStock = product.variants.reduce((sum, v) => sum + v.stock, 0);
  const flashPrice = product.flashSaleItems[0]?.flashPrice ?? null;

  const breadcrumbSchema = buildBreadcrumbSchema([
    { name: "Home", url: "/" },
    { name: product.category.name, url: `/categories/${product.category.slug}` },
    { name: product.title, url: `/products/${product.slug}` },
  ]);

  const productSchema = buildProductSchema({
    title: product.title,
    slug: product.slug,
    description: product.shortDescription || product.description,
    images: product.images,
    brandName: product.brand?.name ?? null,
    categoryName: product.category.name,
    currencyCode: siteConfig.branding.currency.code || "BDT",
    warrantyPeriod: product.warrantyPeriod,
    warrantyPolicy: product.warrantyPolicy,
    flashPrice,
    variants: product.variants.map((v) => ({
      sku: v.sku,
      price: v.price,
      stock: v.stock,
      name: v.name,
    })),
    reviews: product.reviews.map((r) => ({
      reviewerName: r.reviewerName,
      rating: r.rating,
      title: r.title,
      comment: r.comment,
      createdAt: r.createdAt.toISOString(),
    })),
  });

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 space-y-10">
      <JsonLd data={[breadcrumbSchema, productSchema]} />

      <Breadcrumb
        items={[
          { label: "Home", href: "/" },
          { label: product.category.name, href: `/categories/${product.category.slug}` },
          { label: product.title },
        ]}
      />

      <ProductDetailClient
        product={{
          id: product.id,
          title: product.title,
          slug: product.slug,
          shortDescription: product.shortDescription,
          description: product.description,
          warrantyPeriod: product.warrantyPeriod,
          warrantyPolicy: product.warrantyPolicy,
          specs,
          images: product.images,
          brandName: product.brand?.name ?? null,
          categoryName: product.category.name,
          categorySlug: product.category.slug,
          flashPrice,
          variants: product.variants.map((v) => ({
            id: v.id,
            name: v.name,
            color: v.color,
            connectorType: v.connectorType,
            capacity: v.capacity,
            sku: v.sku,
            price: v.price,
            compareAtPrice: v.compareAtPrice,
            stock: v.stock,
            image: v.image,
          })),
          reviews: product.reviews.map((r) => ({
            id: r.id,
            reviewerName: r.reviewerName,
            rating: r.rating,
            title: r.title,
            comment: r.comment,
            adminReply: r.adminReply,
            createdAt: r.createdAt.toISOString(),
          })),
        }}
      />

      {/* Server-Rendered Machine-Readable Overview & Technical Specifications */}
      <section aria-label="Product specifications and overview" className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="lg:col-span-6 rounded-lg border border-border bg-surface p-5 space-y-4">
          <h2 className="text-sm font-semibold uppercase tracking-wider text-primary">
            Hardware Overview
          </h2>
          <p className="text-sm leading-relaxed text-secondary whitespace-pre-line">
            {product.description}
          </p>

          <dl className="grid grid-cols-2 gap-3 border-t border-border pt-4 text-xs">
            <div>
              <dt className="font-medium text-muted">Category</dt>
              <dd className="mt-0.5 font-semibold text-primary">{product.category.name}</dd>
            </div>
            {product.brand?.name && (
              <div>
                <dt className="font-medium text-muted">Brand</dt>
                <dd className="mt-0.5 font-semibold text-primary">{product.brand.name}</dd>
              </div>
            )}
            <div>
              <dt className="font-medium text-muted">Warranty</dt>
              <dd className="mt-0.5 font-semibold text-primary">{product.warrantyPeriod}</dd>
            </div>
            <div>
              <dt className="font-medium text-muted">Availability</dt>
              <dd className="mt-0.5 font-semibold text-primary">
                {totalStock > 0 ? `In Stock (${totalStock} units)` : "Out of Stock"}
              </dd>
            </div>
          </dl>
        </div>

        <div className="lg:col-span-6 rounded-lg border border-border bg-surface overflow-hidden">
          <h2 className="border-b border-border bg-subtle/50 px-5 py-3 text-sm font-semibold uppercase tracking-wider text-primary">
            Technical Specifications
          </h2>
          {specs.length > 0 ? (
            <table className="w-full text-left text-xs">
              <caption className="sr-only">{product.title} Technical Specifications</caption>
              <tbody className="divide-y divide-border">
                {specs.map((sp, i) => (
                  <tr key={`${sp.key}-${i}`}>
                    <th
                      scope="row"
                      className="w-2/5 bg-subtle/20 px-5 py-2.5 font-medium text-secondary"
                    >
                      {sp.key}
                    </th>
                    <td className="px-5 py-2.5 font-mono text-primary">{sp.value}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <p className="p-5 text-xs text-muted">
              Standard certified hardware specifications apply.
            </p>
          )}
        </div>
      </section>

      {related.length > 0 && (
        <section className="space-y-4 border-t border-border pt-8">
          <h2 className="text-lg font-semibold text-primary">Related Hardware</h2>
          <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
            {related.map((p) => (
              <ProductCard
                key={p.id}
                product={{
                  id: p.id,
                  title: p.title,
                  slug: p.slug,
                  brandName: p.brand?.name ?? null,
                  categoryName: p.category.name,
                  warrantyPeriod: p.warrantyPeriod,
                  basePrice: p.basePrice,
                  compareAtPrice: p.compareAtPrice,
                  image: p.images[0] || null,
                  totalStock: p.variants.reduce((s, v) => s + v.stock, 0),
                  defaultVariant: p.variants[0] || null,
                }}
              />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
