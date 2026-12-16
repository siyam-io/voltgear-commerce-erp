import { absoluteUrl, cleanText, getSiteUrl } from "@/lib/seo";

export interface BreadcrumbSchemaItem {
  name: string;
  url?: string;
}

export function buildOrganizationSchema(params: {
  storeName: string;
  tagline?: string;
  logo?: string;
  phone?: string;
  email?: string;
  address?: string;
  socialUrls?: string[];
}) {
  const siteUrl = getSiteUrl();
  return {
    "@context": "https://schema.org",
    "@type": ["Organization", "ElectronicsStore"],
    "@id": `${siteUrl}/#organization`,
    name: params.storeName,
    description:
      params.tagline ||
      "Certified mobile accessories, GaN chargers, power banks, braided USB-C cables, and precision electrical gadgets.",
    url: siteUrl,
    logo: params.logo ? absoluteUrl(params.logo) : absoluteUrl("/icon.svg"),
    image: absoluteUrl("/images/products/hero-flagship.webp"),
    ...(params.phone ? { telephone: params.phone } : {}),
    ...(params.email ? { email: params.email } : {}),
    ...(params.address
      ? {
          address: {
            "@type": "PostalAddress",
            streetAddress: params.address,
            addressCountry: "BD",
          },
        }
      : {}),
    ...(params.socialUrls && params.socialUrls.length > 0 ? { sameAs: params.socialUrls } : {}),
  };
}

export function buildWebSiteSchema(params: { storeName: string }) {
  const siteUrl = getSiteUrl();
  return {
    "@context": "https://schema.org",
    "@type": "WebSite",
    "@id": `${siteUrl}/#website`,
    name: params.storeName,
    url: siteUrl,
    potentialAction: {
      "@type": "SearchAction",
      target: {
        "@type": "EntryPoint",
        urlTemplate: `${siteUrl}/products?q={search_term_string}`,
      },
      "query-input": "required name=search_term_string",
    },
  };
}

export function buildBreadcrumbSchema(items: BreadcrumbSchemaItem[]) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: item.name,
      ...(item.url ? { item: absoluteUrl(item.url) } : {}),
    })),
  };
}

export function buildProductSchema(params: {
  title: string;
  slug: string;
  description: string;
  images: string[];
  brandName?: string | null;
  categoryName: string;
  currencyCode: string;
  warrantyPeriod?: string | null;
  warrantyPolicy?: string | null;
  flashPrice?: number | null;
  variants: Array<{
    sku: string;
    price: number;
    stock: number;
    name: string;
  }>;
  reviews: Array<{
    reviewerName: string;
    rating: number;
    title: string;
    comment: string;
    createdAt: string;
  }>;
}) {
  const productUrl = absoluteUrl(`/products/${params.slug}`);
  const images = params.images.length
    ? params.images.map((img) => absoluteUrl(img))
    : [absoluteUrl("/images/products/hero-flagship.webp")];

  const prices = params.variants.map((v) => params.flashPrice ?? v.price);
  const lowPrice = prices.length ? Math.min(...prices) : 0;
  const highPrice = prices.length ? Math.max(...prices) : lowPrice;
  const totalStock = params.variants.reduce((sum, v) => sum + v.stock, 0);
  const availability =
    totalStock > 0 ? "https://schema.org/InStock" : "https://schema.org/OutOfStock";

  const warrantyObj = params.warrantyPeriod
    ? {
        warranty: {
          "@type": "WarrantyPromise",
          warrantyScope: cleanText(
            params.warrantyPolicy || params.warrantyPeriod,
            180
          ),
        },
      }
    : {};

  const offers =
    params.variants.length > 1 && lowPrice !== highPrice
      ? {
          "@type": "AggregateOffer",
          url: productUrl,
          priceCurrency: params.currencyCode || "BDT",
          lowPrice,
          highPrice,
          offerCount: params.variants.length,
          availability,
          offers: params.variants.map((v) => ({
            "@type": "Offer",
            sku: v.sku,
            name: v.name,
            price: params.flashPrice ?? v.price,
            priceCurrency: params.currencyCode || "BDT",
            availability:
              v.stock > 0 ? "https://schema.org/InStock" : "https://schema.org/OutOfStock",
            url: productUrl,
            itemCondition: "https://schema.org/NewCondition",
            ...warrantyObj,
          })),
        }
      : {
          "@type": "Offer",
          url: productUrl,
          priceCurrency: params.currencyCode || "BDT",
          price: lowPrice,
          availability,
          itemCondition: "https://schema.org/NewCondition",
          ...warrantyObj,
        };

  const reviewCount = params.reviews.length;
  const avgRating =
    reviewCount > 0
      ? Number(
          (
            params.reviews.reduce((sum, r) => sum + r.rating, 0) / reviewCount
          ).toFixed(2)
        )
      : null;

  return {
    "@context": "https://schema.org",
    "@type": "Product",
    name: params.title,
    description: cleanText(params.description, 320),
    image: images,
    sku: params.variants[0]?.sku || params.slug,
    category: params.categoryName,
    url: productUrl,
    ...(params.brandName
      ? {
          brand: {
            "@type": "Brand",
            name: params.brandName,
          },
        }
      : {}),
    offers,
    ...(avgRating !== null && reviewCount > 0
      ? {
          aggregateRating: {
            "@type": "AggregateRating",
            ratingValue: avgRating,
            reviewCount,
            bestRating: 5,
            worstRating: 1,
          },
          review: params.reviews.slice(0, 10).map((r) => ({
            "@type": "Review",
            name: r.title,
            reviewBody: cleanText(r.comment, 300),
            datePublished: r.createdAt,
            author: {
              "@type": "Person",
              name: r.reviewerName,
            },
            reviewRating: {
              "@type": "Rating",
              ratingValue: r.rating,
              bestRating: 5,
              worstRating: 1,
            },
          })),
        }
      : {}),
  };
}

export function buildBlogPostingSchema(params: {
  title: string;
  slug: string;
  excerpt: string;
  content: string;
  coverImage?: string | null;
  authorName: string;
  publishedAt: string;
  updatedAt: string;
  storeName: string;
  tags?: string[];
}) {
  const url = absoluteUrl(`/blog/${params.slug}`);
  return {
    "@context": "https://schema.org",
    "@type": "BlogPosting",
    headline: params.title,
    description: cleanText(params.excerpt, 200),
    articleBody: cleanText(params.content, 800),
    url,
    mainEntityOfPage: {
      "@type": "WebPage",
      "@id": url,
    },
    datePublished: params.publishedAt,
    dateModified: params.updatedAt,
    author: {
      "@type": "Person",
      name: params.authorName,
    },
    publisher: {
      "@type": "Organization",
      name: params.storeName,
      logo: {
        "@type": "ImageObject",
        url: absoluteUrl("/icon.svg"),
      },
    },
    image: params.coverImage
      ? absoluteUrl(params.coverImage)
      : absoluteUrl("/images/products/hero-flagship.webp"),
    ...(params.tags?.length ? { keywords: params.tags.join(", ") } : {}),
  };
}

export function buildItemListSchema(params: {
  name: string;
  url: string;
  items: Array<{
    name: string;
    url: string;
    image?: string | null;
    price?: number;
    currencyCode?: string;
  }>;
}) {
  return {
    "@context": "https://schema.org",
    "@type": "ItemList",
    name: params.name,
    url: absoluteUrl(params.url),
    numberOfItems: params.items.length,
    itemListElement: params.items.slice(0, 24).map((item, idx) => ({
      "@type": "ListItem",
      position: idx + 1,
      name: item.name,
      url: absoluteUrl(item.url),
      ...(item.image ? { image: absoluteUrl(item.image) } : {}),
    })),
  };
}
