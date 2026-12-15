"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { ShieldCheck, ShoppingBag, Zap, Star, CheckCircle2 } from "lucide-react";
import { CurrencyDisplay } from "@/components/shared/CurrencyDisplay";
import { useSite } from "@/components/shared/SiteProvider";
import { Badge, Button, Input, Textarea, useToast } from "@/components/ui";
import { formatDate } from "@/lib/utils";

export interface ProductDetailPayload {
  id: string;
  title: string;
  slug: string;
  shortDescription: string | null;
  description: string;
  warrantyPeriod: string;
  warrantyPolicy: string | null;
  specs: Array<{ key: string; value: string }>;
  images: string[];
  brandName: string | null;
  categoryName: string;
  categorySlug: string;
  flashPrice: number | null;
  variants: Array<{
    id: string;
    name: string;
    color: string | null;
    connectorType: string | null;
    capacity: string | null;
    sku: string;
    price: number;
    compareAtPrice: number | null;
    stock: number;
    image: string | null;
  }>;
  reviews: Array<{
    id: string;
    reviewerName: string;
    rating: number;
    title: string;
    comment: string;
    adminReply: string | null;
    createdAt: string;
  }>;
}

export function ProductDetailClient({ product }: { product: ProductDetailPayload }) {
  const router = useRouter();
  const { addToCart, setCartOpen } = useSite();
  const { toast } = useToast();

  const [selectedVariantId, setSelectedVariantId] = useState(product.variants[0]?.id || "");
  const [qty, setQty] = useState(1);
  const [activeImage, setActiveImage] = useState(
    product.variants[0]?.image || product.images[0] || ""
  );

  // Open review form state
  const [reviews, setReviews] = useState(product.reviews);
  const [reviewerName, setReviewerName] = useState("");
  const [reviewerEmail, setReviewerEmail] = useState("");
  const [rating, setRating] = useState(5);
  const [reviewTitle, setReviewTitle] = useState("");
  const [reviewComment, setReviewComment] = useState("");
  const [submittingReview, setSubmittingReview] = useState(false);

  const selectedVariant =
    product.variants.find((v) => v.id === selectedVariantId) || product.variants[0];

  const activePrice = product.flashPrice ?? selectedVariant?.price ?? 0;
  const comparePrice = product.flashPrice
    ? selectedVariant?.price
    : selectedVariant?.compareAtPrice;

  const avgRating = reviews.length
    ? (reviews.reduce((s, r) => s + r.rating, 0) / reviews.length).toFixed(1)
    : "0.0";

  const handleVariantSelect = (v: ProductDetailPayload["variants"][number]) => {
    setSelectedVariantId(v.id);
    setQty(1);
    if (v.image) setActiveImage(v.image);
  };

  const handleAddToCart = (buyNow = false) => {
    if (!selectedVariant || selectedVariant.stock <= 0) return;
    addToCart(
      {
        productId: product.id,
        variantId: selectedVariant.id,
        slug: product.slug,
        title: product.title,
        variantName: selectedVariant.name,
        sku: selectedVariant.sku,
        image: selectedVariant.image || product.images[0] || "",
        price: activePrice,
        compareAtPrice: comparePrice,
        maxStock: selectedVariant.stock,
      },
      qty
    );
    if (buyNow) {
      router.push("/checkout");
    } else {
      toast({ type: "success", title: "Added to bag", description: `${product.title} (${qty})` });
      setCartOpen(true);
    }
  };

  const handleReviewSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmittingReview(true);
    try {
      const res = await fetch("/api/storefront/reviews", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          productId: product.id,
          reviewerName,
          reviewerEmail,
          rating,
          title: reviewTitle,
          comment: reviewComment,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Submission failed");

      setReviews((prev) => [
        {
          id: data.review.id,
          reviewerName: data.review.reviewerName,
          rating: data.review.rating,
          title: data.review.title,
          comment: data.review.comment,
          adminReply: null,
          createdAt: data.review.createdAt,
        },
        ...prev,
      ]);
      setReviewerName("");
      setReviewerEmail("");
      setRating(5);
      setReviewTitle("");
      setReviewComment("");
      toast({ type: "success", title: "Review published", description: "Thank you for your hardware feedback." });
    } catch (err) {
      toast({
        type: "error",
        title: "Could not submit review",
        description: err instanceof Error ? err.message : "Error",
      });
    } finally {
      setSubmittingReview(false);
    }
  };

  const allImages = Array.from(
    new Set([
      ...product.images,
      ...product.variants.map((v) => v.image).filter((x): x is string => Boolean(x)),
    ])
  );

  return (
    <div className="space-y-12">
      {/* Main Product Grid */}
      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
        {/* Gallery */}
        <div className="lg:col-span-6 space-y-3">
          <div className="aspect-[4/3] overflow-hidden rounded-lg border border-border bg-surface">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={activeImage || `/api/placeholder?title=${encodeURIComponent(product.title)}`}
              alt={product.title}
              className="h-full w-full object-cover"
            />
          </div>
          {allImages.length > 1 && (
            <div className="flex gap-2 overflow-x-auto">
              {allImages.map((img) => (
                <button
                  key={img}
                  type="button"
                  onClick={() => setActiveImage(img)}
                  className={`h-16 w-20 shrink-0 overflow-hidden rounded-md border ${
                    activeImage === img ? "border-accent" : "border-border"
                  }`}
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={img} alt="Thumbnail" className="h-full w-full object-cover" />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Buy Box */}
        <div className="lg:col-span-6 space-y-5">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              {product.brandName && <Badge variant="neutral">{product.brandName}</Badge>}
              <Badge variant="info">{product.categoryName}</Badge>
              {product.flashPrice && <Badge variant="warning">Flash Sale Active</Badge>}
            </div>
            <h1 className="text-2xl font-bold tracking-tight text-primary sm:text-3xl">
              {product.title}
            </h1>
            {product.shortDescription && (
              <p className="text-sm text-secondary">{product.shortDescription}</p>
            )}
          </div>

          {/* Live Price & Stock */}
          <div className="flex items-baseline justify-between border-y border-border py-4">
            <div className="flex items-baseline gap-3">
              <span className="text-3xl font-bold text-primary">
                <CurrencyDisplay amount={activePrice} />
              </span>
              {comparePrice && comparePrice > activePrice && (
                <span className="text-base">
                  <CurrencyDisplay amount={comparePrice} strikethrough />
                </span>
              )}
            </div>
            {selectedVariant && (
              <div className="text-right">
                <Badge variant={selectedVariant.stock > 0 ? "success" : "danger"}>
                  {selectedVariant.stock > 0
                    ? `${selectedVariant.stock} units in stock`
                    : "Out of Stock"}
                </Badge>
                <div className="mt-1 font-mono text-[11px] text-muted">
                  SKU: {selectedVariant.sku}
                </div>
              </div>
            )}
          </div>

          {/* Interactive Variant Selector */}
          <div className="space-y-2.5">
            <span className="text-xs font-semibold uppercase tracking-wider text-secondary">
              Select Configuration ({product.variants.length})
            </span>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              {product.variants.map((v) => {
                const selected = v.id === selectedVariant?.id;
                return (
                  <button
                    key={v.id}
                    type="button"
                    onClick={() => handleVariantSelect(v)}
                    className={`rounded-md border p-3 text-left transition-colors ${
                      selected
                        ? "border-accent bg-accent-soft"
                        : "border-border bg-surface hover:border-border-strong"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-primary">{v.name}</span>
                      <span className="text-xs font-semibold text-primary">
                        <CurrencyDisplay amount={product.flashPrice ?? v.price} />
                      </span>
                    </div>
                    <div className="mt-1 flex items-center justify-between font-mono text-[10px] text-muted">
                      <span>{v.connectorType || v.color || v.sku}</span>
                      <span>{v.stock > 0 ? `${v.stock} available` : "Sold out"}</span>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Qty & Actions */}
          <div className="flex flex-wrap items-center gap-3 pt-1">
            <div className="inline-flex h-11 items-center rounded-md border border-border-strong bg-surface">
              <button
                type="button"
                onClick={() => setQty((q) => Math.max(1, q - 1))}
                className="px-3 text-sm font-medium text-secondary hover:text-primary"
              >
                -
              </button>
              <span className="w-8 text-center text-sm font-semibold tabular-nums">{qty}</span>
              <button
                type="button"
                onClick={() =>
                  setQty((q) => Math.min(selectedVariant?.stock || 1, q + 1))
                }
                className="px-3 text-sm font-medium text-secondary hover:text-primary"
              >
                +
              </button>
            </div>

            <Button
              size="lg"
              className="flex-1"
              disabled={!selectedVariant || selectedVariant.stock <= 0}
              onClick={() => handleAddToCart(false)}
            >
              <ShoppingBag className="h-4 w-4" />
              Add to Bag
            </Button>

            <Button
              size="lg"
              variant="outline"
              disabled={!selectedVariant || selectedVariant.stock <= 0}
              onClick={() => handleAddToCart(true)}
            >
              <Zap className="h-4 w-4" />
              Buy Now
            </Button>
          </div>

          {/* Warranty Card */}
          <div className="rounded-md border border-border bg-subtle/40 p-3.5 flex items-start gap-3">
            <ShieldCheck className="h-5 w-5 text-status-success shrink-0 mt-0.5" />
            <div className="text-xs">
              <div className="font-semibold text-primary">{product.warrantyPeriod}</div>
              {product.warrantyPolicy && (
                <p className="mt-0.5 text-muted">{product.warrantyPolicy}</p>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Description & Technical Specs Table */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="lg:col-span-6 rounded-lg border border-border bg-surface p-5 space-y-3">
          <h2 className="text-sm font-semibold uppercase tracking-wider text-primary">
            Hardware Overview
          </h2>
          <p className="text-sm leading-relaxed text-secondary whitespace-pre-line">
            {product.description}
          </p>
        </div>

        <div className="lg:col-span-6 rounded-lg border border-border bg-surface overflow-hidden">
          <div className="border-b border-border bg-subtle/50 px-5 py-3 text-sm font-semibold uppercase tracking-wider text-primary">
            Technical Specifications
          </div>
          <table className="w-full text-left text-xs">
            <tbody className="divide-y divide-border">
              {product.specs.map((sp, i) => (
                <tr key={i}>
                  <td className="w-2/5 bg-subtle/20 px-5 py-2.5 font-medium text-secondary">
                    {sp.key}
                  </td>
                  <td className="px-5 py-2.5 font-mono text-primary">{sp.value}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Customer Reviews + Open Write a Review Form */}
      <section className="grid grid-cols-1 gap-6 lg:grid-cols-12" id="reviews">
        <div className="lg:col-span-7 space-y-4">
          <div className="flex items-center justify-between border-b border-border pb-3">
            <div>
              <h2 className="text-lg font-semibold text-primary">Customer Reviews</h2>
              <p className="text-xs text-muted tabular-nums">
                {avgRating} / 5.0 average from {reviews.length} review(s)
              </p>
            </div>
          </div>

          {reviews.length === 0 ? (
            <div className="rounded-lg border border-dashed border-border bg-surface p-8 text-center text-xs text-muted">
              No reviews yet. Share your experience with this hardware using the form.
            </div>
          ) : (
            <div className="space-y-3">
              {reviews.map((rev) => (
                <div key={rev.id} className="rounded-lg border border-border bg-surface p-4 space-y-2">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-semibold text-primary">{rev.reviewerName}</span>
                      <span className="inline-flex items-center gap-0.5 text-status-warning">
                        {Array.from({ length: 5 }).map((_, i) => (
                          <Star
                            key={i}
                            className={`h-3 w-3 ${i < rev.rating ? "fill-current" : "opacity-25"}`}
                          />
                        ))}
                      </span>
                    </div>
                    <span className="text-[11px] text-muted">{formatDate(rev.createdAt)}</span>
                  </div>
                  <h3 className="text-xs font-semibold text-primary">{rev.title}</h3>
                  <p className="text-xs leading-relaxed text-secondary">{rev.comment}</p>
                  {rev.adminReply && (
                    <div className="rounded-md border border-border bg-subtle/50 p-2.5 text-xs">
                      <span className="font-semibold text-primary">VoltGear Response: </span>
                      <span className="text-secondary">{rev.adminReply}</span>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Open Write a Review Form */}
        <div className="lg:col-span-5">
          <form
            onSubmit={handleReviewSubmit}
            className="rounded-lg border border-border bg-surface p-5 space-y-4 sticky top-24"
          >
            <div>
              <h3 className="text-sm font-semibold text-primary">Write a Review</h3>
              <p className="text-xs text-muted">
                Open to all hardware owners — no account login required.
              </p>
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-secondary">Rating</label>
              <div className="flex items-center gap-1">
                {[1, 2, 3, 4, 5].map((n) => (
                  <button
                    key={n}
                    type="button"
                    onClick={() => setRating(n)}
                    className={`p-1 ${n <= rating ? "text-status-warning" : "text-border-strong"}`}
                    aria-label={`Rate ${n} stars`}
                  >
                    <Star className={`h-5 w-5 ${n <= rating ? "fill-current" : ""}`} />
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <Input
                label="Your Name"
                value={reviewerName}
                onChange={(e) => setReviewerName(e.target.value)}
                required
              />
              <Input
                label="Email (Optional)"
                type="email"
                value={reviewerEmail}
                onChange={(e) => setReviewerEmail(e.target.value)}
              />
            </div>

            <Input
              label="Review Headline"
              value={reviewTitle}
              onChange={(e) => setReviewTitle(e.target.value)}
              placeholder="e.g. Solid 65W sustained thermal performance"
              required
            />

            <Textarea
              label="Detailed Feedback"
              value={reviewComment}
              onChange={(e) => setReviewComment(e.target.value)}
              placeholder="Share build quality, charging speed, and compatibility notes..."
              rows={4}
              required
            />

            <Button type="submit" className="w-full" loading={submittingReview}>
              <CheckCircle2 className="h-4 w-4" />
              Submit Review
            </Button>
          </form>
        </div>
      </section>
    </div>
  );
}
