"use client";

import React from "react";
import Link from "next/link";
import Image from "next/image";
import { ShoppingBag, ShieldCheck, Plus } from "lucide-react";
import { CurrencyDisplay } from "@/components/shared/CurrencyDisplay";
import { Badge } from "@/components/ui/Badge";
import { useSite } from "@/components/shared/SiteProvider";
import { useToast } from "@/components/ui/Toast";

export interface ProductCardData {
  id: string;
  title: string;
  slug: string;
  brandName?: string | null;
  categoryName?: string | null;
  warrantyPeriod?: string;
  basePrice: number;
  compareAtPrice?: number | null;
  flashPrice?: number | null;
  image?: string | null;
  totalStock: number;
  defaultVariant?: {
    id: string;
    name: string;
    sku: string;
    price: number;
    stock: number;
    image?: string | null;
  } | null;
}

const CARD_IMAGE_SIZES = "(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw";

export function ProductCard({ product }: { product: ProductCardData }) {
  const { addToCart, setCartOpen, storefrontTheme } = useSite();
  const { toast } = useToast();

  const cardStyle = storefrontTheme.cardStyle;
  const activePrice = product.flashPrice ?? product.defaultVariant?.price ?? product.basePrice;
  const comparePrice = product.flashPrice ? product.basePrice : product.compareAtPrice;
  const hasDiscount = Boolean(comparePrice && comparePrice > activePrice);
  const discountPct =
    hasDiscount && comparePrice
      ? Math.round(((comparePrice - activePrice) / comparePrice) * 100)
      : 0;
  const inStock = product.totalStock > 0;
  const imgSrc = product.image || `/api/placeholder?title=${encodeURIComponent(product.title)}`;
  const isPlaceholder = imgSrc.startsWith("/api/placeholder");
  const imgAlt = [product.brandName, product.title, product.categoryName]
    .filter(Boolean)
    .join(" — ");

  const handleQuickAdd = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (!product.defaultVariant || product.defaultVariant.stock <= 0) return;
    addToCart({
      productId: product.id,
      variantId: product.defaultVariant.id,
      slug: product.slug,
      title: product.title,
      variantName: product.defaultVariant.name,
      sku: product.defaultVariant.sku,
      image: product.defaultVariant.image || product.image || "",
      price: activePrice,
      compareAtPrice: comparePrice,
      maxStock: product.defaultVariant.stock,
    });
    toast({ type: "success", title: "Added to bag", description: product.title });
    setCartOpen(true);
  };

  // 1. Apple Store / Nothing Tech Studio Clean Card (Default)
  if (cardStyle === "studio-clean") {
    return (
      <article className="group flex flex-col">
        <div className="relative aspect-[4/3] overflow-hidden rounded-lg bg-subtle transition-all duration-300 group-hover:shadow-sm">
          <Link href={`/products/${product.slug}`} className="block h-full w-full">
            <Image
              src={imgSrc}
              alt={imgAlt}
              fill
              loading="lazy"
              unoptimized={isPlaceholder}
              sizes={CARD_IMAGE_SIZES}
              className="object-cover transition-transform duration-500 ease-out group-hover:scale-[1.04]"
            />
          </Link>
          <div className="pointer-events-none absolute left-3 top-3 flex gap-1.5">
            {product.flashPrice && (
              <span className="rounded-full bg-accent-secondary px-2.5 py-0.5 text-[10px] font-semibold tracking-wide text-white">
                Flash
              </span>
            )}
            {hasDiscount && (
              <span className="rounded-full bg-surface/95 backdrop-blur-sm px-2.5 py-0.5 text-[10px] font-semibold text-primary">
                -{discountPct}%
              </span>
            )}
            {!inStock && (
              <span className="rounded-full bg-status-danger px-2.5 py-0.5 text-[10px] font-semibold text-white">
                Sold Out
              </span>
            )}
          </div>

          <button
            type="button"
            disabled={!inStock || !product.defaultVariant}
            onClick={handleQuickAdd}
            aria-label={`Add ${product.title} to bag`}
            className="absolute bottom-3 right-3 inline-flex h-9 w-9 items-center justify-center rounded-full bg-surface/95 text-primary shadow-sm border border-border opacity-95 transition-all hover:bg-accent hover:text-accent-foreground hover:border-accent disabled:opacity-35"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <div className="pt-3.5 px-0.5 flex-1 flex flex-col">
          <div className="text-[11px] font-medium text-muted">
            {product.brandName || product.categoryName}
          </div>
          <Link
            href={`/products/${product.slug}`}
            className="mt-1 line-clamp-2 text-sm font-semibold leading-snug text-primary group-hover:opacity-80 transition-opacity"
          >
            {product.title}
          </Link>
          <div className="mt-auto pt-2 flex items-baseline gap-2">
            <span className="text-sm font-semibold text-primary">
              <CurrencyDisplay amount={activePrice} />
            </span>
            {hasDiscount && (
              <span className="text-xs">
                <CurrencyDisplay amount={comparePrice} strikethrough />
              </span>
            )}
          </div>
        </div>
      </article>
    );
  }

  // 2. Editorial Airy Card (Bellroy / Monocle)
  if (cardStyle === "editorial-airy") {
    return (
      <article className="group flex flex-col rounded-lg bg-surface p-3 border border-border/70 transition-colors hover:border-border-strong">
        <Link
          href={`/products/${product.slug}`}
          className="relative block aspect-[4/3] overflow-hidden rounded-md bg-subtle"
        >
          <Image
            src={imgSrc}
            alt={imgAlt}
            fill
            loading="lazy"
            unoptimized={isPlaceholder}
            sizes={CARD_IMAGE_SIZES}
            className="object-cover transition-transform duration-500 group-hover:scale-[1.03]"
          />
        </Link>
        <div className="pt-4 pb-1 px-1 flex-1 flex flex-col text-center">
          <span className="font-mono text-[10px] uppercase tracking-[0.16em] text-muted">
            {product.brandName || product.categoryName}
          </span>
          <Link
            href={`/products/${product.slug}`}
            className="mt-1.5 line-clamp-2 text-sm font-medium text-primary hover:underline underline-offset-4"
          >
            {product.title}
          </Link>
          <div className="mt-auto pt-3 flex items-center justify-center gap-2">
            <span className="text-sm font-semibold text-primary">
              <CurrencyDisplay amount={activePrice} />
            </span>
            {hasDiscount && (
              <span className="text-xs">
                <CurrencyDisplay amount={comparePrice} strikethrough />
              </span>
            )}
          </div>
          <button
            type="button"
            disabled={!inStock || !product.defaultVariant}
            onClick={handleQuickAdd}
            className="mt-3 w-full rounded-md border border-border-strong py-2 text-xs font-medium text-primary hover:bg-accent hover:text-accent-foreground hover:border-accent transition-colors disabled:opacity-40"
          >
            {inStock ? "Add to Bag" : "Out of Stock"}
          </button>
        </div>
      </article>
    );
  }

  // 3. Retail Bold High-Conversion Card
  if (cardStyle === "retail-bold") {
    return (
      <article className="group flex flex-col overflow-hidden rounded-lg border border-border bg-surface shadow-xs hover:shadow-md transition-shadow">
        <Link
          href={`/products/${product.slug}`}
          className="relative block aspect-[4/3] overflow-hidden bg-subtle"
        >
          <Image
            src={imgSrc}
            alt={imgAlt}
            fill
            loading="lazy"
            unoptimized={isPlaceholder}
            sizes={CARD_IMAGE_SIZES}
            className="object-cover transition-transform duration-300 group-hover:scale-[1.04]"
          />
          <div className="absolute left-2.5 top-2.5 flex gap-1.5">
            {hasDiscount && <Badge variant="danger">Save {discountPct}%</Badge>}
            {product.flashPrice && <Badge variant="warning">Flash</Badge>}
          </div>
        </Link>
        <div className="flex flex-1 flex-col p-4">
          <div className="text-[11px] font-semibold uppercase tracking-wide text-accent">
            {product.brandName || product.categoryName}
          </div>
          <Link
            href={`/products/${product.slug}`}
            className="mt-1 line-clamp-2 text-sm font-semibold text-primary hover:text-accent"
          >
            {product.title}
          </Link>
          <div className="mt-auto pt-3 space-y-2.5">
            <div className="flex items-baseline gap-2">
              <span className="text-lg font-bold text-primary">
                <CurrencyDisplay amount={activePrice} />
              </span>
              {hasDiscount && (
                <span className="text-xs">
                  <CurrencyDisplay amount={comparePrice} strikethrough />
                </span>
              )}
            </div>
            <button
              type="button"
              disabled={!inStock || !product.defaultVariant}
              onClick={handleQuickAdd}
              className="flex h-9 w-full items-center justify-center gap-1.5 rounded-md bg-accent text-xs font-semibold text-accent-foreground hover:bg-accent-hover transition-colors disabled:opacity-40"
            >
              <ShoppingBag className="h-3.5 w-3.5" aria-hidden="true" />
              {inStock ? "Add to Bag" : "Out of Stock"}
            </button>
          </div>
        </div>
      </article>
    );
  }

  // 4. Spec Bordered (Flagship Hardware / Swiss Industrial)
  return (
    <article className="group flex flex-col overflow-hidden rounded-lg border border-border bg-surface transition-colors hover:border-border-strong">
      <Link
        href={`/products/${product.slug}`}
        className="relative block aspect-[4/3] overflow-hidden bg-subtle"
      >
        <Image
          src={imgSrc}
          alt={imgAlt}
          fill
          loading="lazy"
          unoptimized={isPlaceholder}
          sizes={CARD_IMAGE_SIZES}
          className="object-cover transition-transform duration-300 group-hover:scale-[1.03]"
        />
        <div className="absolute left-2.5 top-2.5 flex flex-wrap gap-1.5">
          {product.flashPrice && <Badge variant="warning">Flash Deal</Badge>}
          {hasDiscount && <Badge variant="accent">-{discountPct}%</Badge>}
          {!inStock && <Badge variant="danger">Out of Stock</Badge>}
        </div>
      </Link>

      <div className="flex flex-1 flex-col p-3.5">
        <div className="flex items-center justify-between gap-2 font-mono text-[10px] font-medium uppercase tracking-wider text-muted">
          <span className="truncate">{product.brandName || product.categoryName || "Hardware"}</span>
          {product.warrantyPeriod && (
            <span className="inline-flex shrink-0 items-center gap-1 text-[10px] text-secondary">
              <ShieldCheck className="h-3 w-3" aria-hidden="true" />
              Warranty
            </span>
          )}
        </div>

        <Link
          href={`/products/${product.slug}`}
          className="mt-1.5 line-clamp-2 text-sm font-semibold leading-snug text-primary hover:underline"
        >
          {product.title}
        </Link>

        <div className="mt-auto pt-3 flex items-end justify-between gap-2 border-t border-border/60">
          <div>
            <div className="text-base font-semibold text-primary">
              <CurrencyDisplay amount={activePrice} />
            </div>
            {hasDiscount && (
              <div className="text-xs">
                <CurrencyDisplay amount={comparePrice} strikethrough />
              </div>
            )}
          </div>

          <button
            type="button"
            disabled={!inStock || !product.defaultVariant}
            onClick={handleQuickAdd}
            aria-label={`Add ${product.title} to bag`}
            className="inline-flex h-8 items-center gap-1.5 rounded-md border border-border-strong bg-surface px-2.5 text-xs font-medium text-primary hover:bg-accent hover:text-accent-foreground hover:border-accent transition-colors disabled:opacity-40 disabled:pointer-events-none"
          >
            <ShoppingBag className="h-3.5 w-3.5" aria-hidden="true" />
            Add
          </button>
        </div>
      </div>
    </article>
  );
}
