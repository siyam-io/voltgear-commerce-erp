import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getPublicSiteConfig } from "@/lib/settings";
import { absoluteUrl, cleanText } from "@/lib/seo";
import { formatCurrency } from "@/lib/currency";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const now = new Date();
    const [config, products, posts] = await Promise.all([
      getPublicSiteConfig(),
      prisma.product.findMany({
        where: { isActive: true },
        orderBy: [{ featured: "desc" }, { category: { sortOrder: "asc" } }, { title: "asc" }],
        include: {
          brand: { select: { name: true } },
          category: { select: { name: true, slug: true } },
          variants: {
            where: { isActive: true },
            orderBy: { price: "asc" },
          },
          flashSaleItems: {
            where: { flashSale: { isActive: true, startAt: { lte: now }, endAt: { gte: now } } },
            select: { flashPrice: true },
          },
        },
      }),
      prisma.blogPost.findMany({
        where: { isPublished: true },
        orderBy: { publishedAt: "desc" },
        select: { title: true, slug: true, category: true, excerpt: true, authorName: true },
      }),
    ]);

    const { branding, contacts } = config;
    const currency = branding.currency;

    const lines: string[] = [
      `# ${branding.storeName} — Complete Machine-Readable Product Catalog`,
      ``,
      `> ${branding.tagline}`,
      `> Currency: ${currency.code} (${currency.symbol}) | Support: ${contacts.phone} | ${contacts.supportEmail}`,
      `> Store Address: ${contacts.address}`,
      ``,
      `---`,
      ``,
      `## Complete Product Catalog (${products.length} Active Items)`,
      ``,
    ];

    for (const p of products) {
      const totalStock = p.variants.reduce((sum, v) => sum + v.stock, 0);
      const flashPrice = p.flashSaleItems[0]?.flashPrice ?? null;
      const specs = Array.isArray(p.specs)
        ? (p.specs as Array<{ key: string; value: string }>)
        : [];

      lines.push(`### ${p.title}`);
      lines.push(`- URL: ${absoluteUrl(`/products/${p.slug}`)}`);
      lines.push(`- Category: ${p.category.name} (${absoluteUrl(`/categories/${p.category.slug}`)})`);
      if (p.brand?.name) lines.push(`- Brand: ${p.brand.name}`);
      lines.push(`- Stock Status: ${totalStock > 0 ? `In Stock (${totalStock} units)` : "Out of Stock"}`);
      lines.push(
        `- Price: ${formatCurrency(flashPrice ?? p.basePrice, currency)}${
          flashPrice ? ` (Flash Sale; Regular ${formatCurrency(p.basePrice, currency)})` : ""
        }`
      );
      lines.push(
        `- Warranty: ${p.warrantyPeriod}${p.warrantyPolicy ? ` — ${cleanText(p.warrantyPolicy, 180)}` : ""}`
      );
      if (p.shortDescription || p.description) {
        lines.push(`- Summary: ${cleanText(p.shortDescription || p.description, 260)}`);
      }

      if (p.variants.length > 0) {
        lines.push(`- Variants:`);
        for (const v of p.variants) {
          const attrs = [v.color, v.connectorType, v.capacity].filter(Boolean).join(" / ");
          lines.push(
            `  - ${v.name} (SKU: ${v.sku}${attrs ? `, ${attrs}` : ""}): ${formatCurrency(
              flashPrice ?? v.price,
              currency
            )} — ${v.stock > 0 ? `${v.stock} in stock` : "Sold out"}`
          );
        }
      }

      if (specs.length > 0) {
        lines.push(`- Technical Specifications:`);
        for (const sp of specs) {
          if (sp.key && sp.value) {
            lines.push(`  - ${sp.key}: ${sp.value}`);
          }
        }
      }

      lines.push(``);
    }

    if (posts.length > 0) {
      lines.push(`---`, ``, `## Engineering Guides & Articles (${posts.length})`, ``);
      for (const post of posts) {
        lines.push(`- **${post.title}** (${post.category}, by ${post.authorName})`);
        lines.push(`  - URL: ${absoluteUrl(`/blog/${post.slug}`)}`);
        lines.push(`  - Summary: ${cleanText(post.excerpt, 240)}`);
      }
    }

    return new NextResponse(lines.join("\n"), {
      headers: {
        "Content-Type": "text/plain; charset=utf-8",
        "Cache-Control": "public, s-maxage=300, stale-while-revalidate=600",
      },
    });
  } catch (err) {
    console.error("[GET /llms-full.txt]", err);
    return new NextResponse("# VoltGear Full Catalog\n\nCatalog temporarily unavailable.", {
      status: 200,
      headers: { "Content-Type": "text/plain; charset=utf-8" },
    });
  }
}
