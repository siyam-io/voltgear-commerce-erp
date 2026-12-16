import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getPublicSiteConfig } from "@/lib/settings";
import { absoluteUrl, getSiteUrl } from "@/lib/seo";
import { formatCurrency } from "@/lib/currency";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const [config, categories, featuredProducts, recentPosts] = await Promise.all([
      getPublicSiteConfig(),
      prisma.category.findMany({
        where: { isActive: true, parentId: null },
        orderBy: { sortOrder: "asc" },
        select: {
          name: true,
          slug: true,
          description: true,
          _count: { select: { products: true } },
        },
      }),
      prisma.product.findMany({
        where: { isActive: true },
        orderBy: [{ featured: "desc" }, { createdAt: "desc" }],
        take: 15,
        select: {
          title: true,
          slug: true,
          basePrice: true,
          warrantyPeriod: true,
          shortDescription: true,
          brand: { select: { name: true } },
          category: { select: { name: true } },
          variants: {
            where: { isActive: true },
            select: { stock: true, price: true },
          },
        },
      }),
      prisma.blogPost.findMany({
        where: { isPublished: true },
        orderBy: { publishedAt: "desc" },
        take: 6,
        select: { title: true, slug: true, excerpt: true },
      }),
    ]);

    const { branding, contacts, shippingMethods } = config;
    const siteUrl = getSiteUrl();

    const lines: string[] = [
      `# ${branding.storeName}`,
      ``,
      `> ${branding.tagline} — Certified mobile accessories, GaN chargers, high-wattage power banks, E-Marker USB-C cables, ANC audio, and electrical gadgets.`,
      ``,
      `- Website: ${siteUrl}`,
      `- Full Product Catalog Feed (LLM): ${absoluteUrl("/llms-full.txt")}`,
      `- XML Sitemap: ${absoluteUrl("/sitemap.xml")}`,
      `- Currency: ${branding.currency.code} (${branding.currency.symbol})`,
      ``,
      `## Contact & Store Information`,
      `- Phone: ${contacts.phone}`,
      `- Support Email: ${contacts.supportEmail}`,
      `- Address: ${contacts.address}`,
      `- Business Hours: ${contacts.businessHours}`,
      ``,
      `## Shipping & Warranty Policies`,
      `- Warranty: Every product includes serial-verified official replacement warranty (typically 6 to 18 months depending on model).`,
      ...shippingMethods.map(
        (m) =>
          `- ${m.name} (${m.zone}): ${formatCurrency(m.baseFee, branding.currency)} (${m.estimatedDays})${
            m.freeThreshold ? ` — Free over ${formatCurrency(m.freeThreshold, branding.currency)}` : ""
          }`
      ),
      ``,
      `## Primary Categories`,
      ...categories.map(
        (c) =>
          `- [${c.name}](${absoluteUrl(`/categories/${c.slug}`)}) (${c._count.products} products)${
            c.description ? `: ${c.description}` : ""
          }`
      ),
      ``,
      `## Featured & Popular Products`,
      ...featuredProducts.map((p) => {
        const totalStock = p.variants.reduce((s, v) => s + v.stock, 0);
        const minPrice = p.variants.length
          ? Math.min(...p.variants.map((v) => v.price))
          : p.basePrice;
        const status = totalStock > 0 ? "In Stock" : "Out of Stock";
        const brand = p.brand?.name ? `${p.brand.name} · ` : "";
        return `- [${p.title}](${absoluteUrl(`/products/${p.slug}`)}) — ${brand}${p.category.name} | ${formatCurrency(minPrice, branding.currency)} | ${status} | ${p.warrantyPeriod}`;
      }),
      ``,
      `## Key Storefront Pages`,
      `- [All Products Catalog](${absoluteUrl("/products")})`,
      `- [Hardware Categories](${absoluteUrl("/categories")})`,
      `- [Live Flash Sales](${absoluteUrl("/flash-sale")})`,
      `- [Engineering Guides & Blog](${absoluteUrl("/blog")})`,
      `- [Track Your Order](${absoluteUrl("/track-order")})`,
    ];

    if (recentPosts.length > 0) {
      lines.push(
        ``,
        `## Recent Hardware Guides`,
        ...recentPosts.map(
          (post) => `- [${post.title}](${absoluteUrl(`/blog/${post.slug}`)}): ${post.excerpt}`
        )
      );
    }

    return new NextResponse(lines.join("\n"), {
      headers: {
        "Content-Type": "text/plain; charset=utf-8",
        "Cache-Control": "public, s-maxage=300, stale-while-revalidate=600",
      },
    });
  } catch (err) {
    console.error("[GET /llms.txt]", err);
    return new NextResponse("# VoltGear\n\nCatalog temporarily unavailable.", {
      status: 200,
      headers: { "Content-Type": "text/plain; charset=utf-8" },
    });
  }
}
