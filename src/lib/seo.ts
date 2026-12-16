import type { Metadata } from "next";
import { getPublicSiteConfig } from "@/lib/settings";

export function getSiteUrl(): string {
  const raw =
    process.env.NEXT_PUBLIC_SITE_URL ||
    process.env.SITE_URL ||
    (process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : "http://localhost:3000");
  return raw.replace(/\/+$/, "");
}

export function absoluteUrl(path = "/"): string {
  if (/^https?:\/\//i.test(path)) return path;
  const normalized = path.startsWith("/") ? path : `/${path}`;
  return `${getSiteUrl()}${normalized}`;
}

export function cleanText(input: string | null | undefined, maxLength = 160): string {
  if (!input) return "";
  const stripped = input
    .replace(/<[^>]+>/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  if (stripped.length <= maxLength) return stripped;
  return `${stripped.slice(0, maxLength - 1).trimEnd()}…`;
}

export interface BuildMetadataOptions {
  title?: string;
  description?: string;
  keywords?: string[];
  path?: string;
  image?: string | null;
  type?: "website" | "article";
  noIndex?: boolean;
  publishedTime?: string | null;
  modifiedTime?: string | null;
  authors?: string[];
  storeName?: string;
  tagline?: string;
  favicon?: string;
}

export async function buildMetadata(options: BuildMetadataOptions = {}): Promise<Metadata> {
  const config =
    options.storeName && options.tagline !== undefined
      ? null
      : await getPublicSiteConfig();

  const storeName = options.storeName || config?.branding.storeName || "VoltGear";
  const tagline = options.tagline ?? config?.branding.tagline ?? "Precision Power & Mobile Hardware";
  const favicon = options.favicon ?? config?.branding.favicon ?? "";

  const defaultDescription =
    "Certified mobile accessories, GaN chargers, 140W power banks, braided USB-C cables, ANC audio, and precision electrical gadgets with official warranty.";

  const pageTitle = options.title?.trim();
  const fullTitle = pageTitle ? `${pageTitle} | ${storeName}` : `${storeName} — ${tagline}`;
  const description = cleanText(options.description || defaultDescription, 165);
  const canonicalUrl = absoluteUrl(options.path || "/");
  const ogImageUrl = absoluteUrl(options.image || "/images/products/hero-flagship.webp");

  const robots: Metadata["robots"] = options.noIndex
    ? {
        index: false,
        follow: false,
        googleBot: {
          index: false,
          follow: false,
          noimageindex: true,
        },
      }
    : {
        index: true,
        follow: true,
        googleBot: {
          index: true,
          follow: true,
          "max-video-preview": -1,
          "max-image-preview": "large",
          "max-snippet": -1,
        },
      };

  return {
    metadataBase: new URL(getSiteUrl()),
    title: pageTitle
      ? {
          default: fullTitle,
          template: `%s | ${storeName}`,
        }
      : {
          default: `${storeName} — ${tagline}`,
          template: `%s | ${storeName}`,
        },
    description,
    keywords: options.keywords?.length
      ? options.keywords
      : [
          storeName,
          "mobile accessories",
          "GaN charger",
          "USB-C PD cable",
          "power bank",
          "electrical gadgets",
          "official warranty",
        ],
    alternates: {
      canonical: canonicalUrl,
    },
    robots,
    icons: favicon ? { icon: favicon } : undefined,
    openGraph: {
      type: options.type || "website",
      title: fullTitle,
      description,
      url: canonicalUrl,
      siteName: storeName,
      images: [
        {
          url: ogImageUrl,
          width: 1200,
          height: 630,
          alt: pageTitle || storeName,
        },
      ],
      ...(options.type === "article" && options.publishedTime
        ? {
            publishedTime: options.publishedTime,
            ...(options.modifiedTime ? { modifiedTime: options.modifiedTime } : {}),
            ...(options.authors?.length ? { authors: options.authors } : {}),
          }
        : {}),
    },
    twitter: {
      card: "summary_large_image",
      title: fullTitle,
      description,
      images: [ogImageUrl],
    },
  };
}
