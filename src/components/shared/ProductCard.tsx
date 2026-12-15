"use client";

import React from "react";
import Link from "next/link";
import { ShoppingBag, ShieldCheck } from "lucide-react";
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

export function ProductCard({ product }: { product: ProductCardData }) {
  const { addToCart, setCartOpen } = useSite();
  const { toast } = useToast();

  const activePrice = product.flashPrice ?? product.defaultVariant?.price ?? product.basePrice;
  const comparePrice = product.flashPrice ? product.basePrice : product.compareAtPrice;
  const hasDiscount = comparePrice && comparePrice > activePrice;
  const discountPct = hasDiscount ? Math.round(((comparePrice - activePrice) / comparePrice) * 100) : 0;
  const inStock = product.totalStock > 0;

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

  return (
    <div className="group flex flex-col overflow-hidden rounded-lg border border-border bg-surface transition-colors hover:border-border-strong">
      <Link href={`/products/${product.slug}`} className="relative block aspect-[4/3] overflow-hidden bg-subtle">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={product.image || `/api/placeholder?title=${encodeURIComponent(product.title)}`}
          alt={product.title}
          className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
        />
        <div className="absolute left-2.5 top-2.5 flex flex-wrap gap-1.5">
          {product.flashPrice && <Badge variant="warning">Flash Deal</Badge>}
          {hasDiscount && <Badge variant="accent">-{discountPct}%</Badge>}
          {!inStock && <Badge variant="danger">Out of Stock</Badge>}
        </div>
      </Link>

      <div className="flex flex-1 flex-col p-3.5">
        <div className="flex items-center justify-between gap-2 text-[11px] font-medium uppercase tracking-wider text-muted">
          <span className="truncate">{product.brandName || product.categoryName || "Hardware"}</span>
          {product.warrantyPeriod && (
            <span className="inline-flex shrink-0 items-center gap-1 text-[10px] text-secondary">
              <ShieldCheck className="h-3 w-3" />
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
            className="inline-flex h-8 items-center gap-1.5 rounded-md border border-border-strong bg-surface px-2.5 text-xs font-medium text-primary hover:bg-accent hover:text-accent-foreground hover:border-accent transition-colors disabled:opacity-40 disabled:pointer-events-none"
          >
            <ShoppingBag className="h-3.5 w-3.5" />
            Add
          </button>
        </div>
      </div>
    </div>
  );
}
