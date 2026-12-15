import React from "react";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { Breadcrumb } from "@/components/ui/Breadcrumb";
import { ProductCard } from "@/components/shared/ProductCard";
import { ProductDetailClient } from "@/components/storefront/ProductDetailClient";

export const dynamic = "force-dynamic";

export default async function ProductDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const now = new Date();

  const product = await prisma.product.findUnique({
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
  });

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

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 space-y-10">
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
          flashPrice: product.flashSaleItems[0]?.flashPrice ?? null,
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

      {related.length > 0 && (
        <section className="space-y-4 border-t border-border pt-8">
          <h2 className="text-lg font-semibold text-primary">Related Hardware</h2>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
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
