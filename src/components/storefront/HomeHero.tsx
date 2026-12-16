"use client";

import React from "react";
import Link from "next/link";
import Image from "next/image";
import { ArrowRight, Zap, ShieldCheck } from "lucide-react";
import { useSite } from "@/components/shared/SiteProvider";

export function HomeHero() {
  const { storefrontTheme } = useSite();
  const style = storefrontTheme.heroStyle;

  if (style === "apple-editorial") {
    return (
      <section className="space-y-8 pt-2">
        <div className="mx-auto max-w-3xl text-center space-y-5">
          <div className="inline-flex items-center gap-2 rounded-full border border-border bg-surface px-3.5 py-1 text-[11px] font-medium text-secondary">
            <span className="h-1.5 w-1.5 rounded-full bg-accent-secondary" aria-hidden="true" />
            GaN PD 3.1 Architecture • Official Warranty Hardware
          </div>
          <h1
            className="text-4xl font-bold tracking-tight text-primary sm:text-5xl lg:text-6xl leading-[1.06]"
            style={{ fontFamily: "var(--font-display, var(--font-sans))" }}
          >
            Engineered power for modern mobile hardware.
          </h1>
          <p className="mx-auto max-w-xl text-sm sm:text-base leading-relaxed text-secondary">
            Authentic GaN chargers, 140W laptop power banks, E-Marker USB-C cables, and active
            noise-cancelling audio — curated and serial-verified.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
            <Link
              href="/products"
              className="inline-flex h-11 items-center gap-2 rounded-full bg-accent px-7 text-sm font-medium text-accent-foreground hover:bg-accent-hover transition-colors"
            >
              Shop Collection
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
            <Link
              href="/flash-sale"
              className="inline-flex h-11 items-center gap-2 rounded-full border border-border-strong bg-surface px-6 text-sm font-medium text-primary hover:bg-subtle transition-colors"
            >
              Explore Flash Drop
            </Link>
          </div>
        </div>

        <div className="relative aspect-[16/8] w-full overflow-hidden rounded-lg border border-border bg-subtle">
          <Image
            src="/images/products/hero-flagship.webp"
            alt="VoltGear Flagship Mobile Power Hardware Collection — GaN chargers, 140W power banks, and USB-C cables"
            fill
            priority
            fetchPriority="high"
            sizes="(max-width: 1280px) 100vw, 1248px"
            className="object-cover"
          />
        </div>
      </section>
    );
  }

  if (style === "luxury-asymmetric") {
    return (
      <section className="grid grid-cols-1 gap-8 lg:grid-cols-12 items-center py-2">
        <div className="lg:col-span-5 space-y-6">
          <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-muted">
            Collection 04 — Mobile Power
          </p>
          <h1
            className="text-3xl sm:text-4xl lg:text-5xl font-semibold tracking-tight text-primary leading-[1.1]"
            style={{ fontFamily: "var(--font-display, var(--font-sans))" }}
          >
            Quietly refined charging essentials.
          </h1>
          <p className="text-sm leading-relaxed text-secondary">
            Thoughtfully selected GaN adapters, magnetic power packs, and braided interconnects
            built to disappear into your daily carry.
          </p>
          <div className="flex items-center gap-4 pt-2">
            <Link
              href="/products"
              className="inline-flex h-11 items-center gap-2 rounded-md bg-accent px-6 text-sm font-medium text-accent-foreground hover:bg-accent-hover transition-colors"
            >
              Explore Catalog
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
            <Link
              href="/categories"
              className="text-sm font-medium text-primary underline underline-offset-4 hover:opacity-80"
            >
              Browse Categories
            </Link>
          </div>
        </div>
        <div className="lg:col-span-7 relative aspect-[16/10] w-full overflow-hidden rounded-lg border border-border bg-subtle">
          <Image
            src="/images/products/hero-flagship.webp"
            alt="VoltGear Editorial Mobile Power Collection"
            fill
            priority
            fetchPriority="high"
            sizes="(max-width: 1024px) 100vw, 58vw"
            className="object-cover"
          />
        </div>
      </section>
    );
  }

  if (style === "swiss-grid") {
    return (
      <section className="border border-border-strong bg-surface">
        <div className="grid grid-cols-1 lg:grid-cols-12">
          <div className="p-6 sm:p-8 lg:col-span-6 flex flex-col justify-between border-b lg:border-b-0 lg:border-r border-border-strong space-y-6">
            <div className="flex items-center justify-between font-mono text-[11px] uppercase tracking-widest text-muted">
              <span>SPEC // VG-2026</span>
              <span className="text-accent-secondary">PD 3.1 / 140W</span>
            </div>
            <div className="space-y-3">
              <h1
                className="text-3xl sm:text-4xl font-bold uppercase tracking-tight text-primary leading-[1.05]"
                style={{ fontFamily: "var(--font-display, var(--font-sans))" }}
              >
                Precision Power &amp; Mobile Hardware.
              </h1>
              <p className="text-xs sm:text-sm text-secondary leading-relaxed">
                Industrial-grade GaN semiconductors, E-Marker copper cabling, and verified acoustic
                hardware with serial-tracked warranty.
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <Link
                href="/products"
                className="inline-flex h-10 items-center gap-2 bg-accent px-5 text-xs font-mono uppercase tracking-wider text-accent-foreground hover:bg-accent-hover"
              >
                Catalog [08]
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
              <Link
                href="/flash-sale"
                className="inline-flex h-10 items-center gap-2 border border-border-strong px-5 text-xs font-mono uppercase tracking-wider text-primary hover:bg-subtle"
              >
                Flash Drop
              </Link>
            </div>
          </div>
          <div className="lg:col-span-6 relative aspect-[16/10] w-full bg-subtle">
            <Image
              src="/images/products/hero-flagship.webp"
              alt="VoltGear Industrial Hardware Grid"
              fill
              priority
              fetchPriority="high"
              sizes="(max-width: 1024px) 100vw, 50vw"
              className="object-cover"
            />
          </div>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-4 border-t border-border-strong divide-x divide-border-strong font-mono text-xs">
          {[
            { k: "01 / OUTPUT", v: "140W MAX PD" },
            { k: "02 / VERIFIED", v: "100% SEALED" },
            { k: "03 / WARRANTY", v: "UP TO 18 MO" },
            { k: "04 / DISPATCH", v: "24H DHAKA" },
          ].map((m) => (
            <div key={m.k} className="p-3.5">
              <div className="text-[10px] text-muted">{m.k}</div>
              <div className="mt-0.5 font-semibold text-primary">{m.v}</div>
            </div>
          ))}
        </div>
      </section>
    );
  }

  if (style === "retail-showcase") {
    return (
      <section className="overflow-hidden rounded-lg border border-border bg-surface shadow-sm">
        <div className="grid grid-cols-1 lg:grid-cols-12 items-center">
          <div className="p-6 sm:p-10 lg:col-span-6 space-y-5">
            <div className="inline-flex items-center gap-1.5 rounded-md bg-accent/10 px-3 py-1 text-xs font-semibold text-accent">
              <Zap className="h-3.5 w-3.5" aria-hidden="true" />
              Flash Drop Live — Save up to 25%
            </div>
            <h1
              className="text-3xl sm:text-4xl font-bold tracking-tight text-primary leading-tight"
              style={{ fontFamily: "var(--font-display, var(--font-sans))" }}
            >
              Official Chargers, Power Banks &amp; Audio Gear.
            </h1>
            <p className="text-sm text-secondary">
              Genuine Anker, Ugreen, Baseus, Oraimo &amp; Samsung accessories with nationwide COD,
              SSLCommerz checkout, and instant warranty verification.
            </p>
            <div className="flex flex-wrap gap-3">
              <Link
                href="/products"
                className="inline-flex h-11 items-center gap-2 rounded-md bg-accent px-6 text-sm font-semibold text-accent-foreground hover:bg-accent-hover"
              >
                Shop All Deals
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
              <Link
                href="/track-order"
                className="inline-flex h-11 items-center gap-2 rounded-md border border-border-strong bg-surface px-5 text-sm font-medium text-primary hover:bg-subtle"
              >
                Track Order
              </Link>
            </div>
          </div>
          <div className="lg:col-span-6 relative aspect-[16/10] w-full bg-subtle">
            <Image
              src="/images/products/hero-flagship.webp"
              alt="VoltGear Storefront — Official Chargers, Power Banks, and Audio Gear"
              fill
              priority
              fetchPriority="high"
              sizes="(max-width: 1024px) 100vw, 50vw"
              className="object-cover"
            />
          </div>
        </div>
      </section>
    );
  }

  // Default fallback: split-telemetry (Flagship Hardware)
  return (
    <section className="overflow-hidden rounded-lg border border-border bg-surface">
      <div className="grid grid-cols-1 lg:grid-cols-12">
        <div className="flex flex-col justify-center p-6 sm:p-10 lg:col-span-6 space-y-5">
          <div className="inline-flex w-fit items-center gap-2 rounded-sm border border-border-strong bg-subtle px-2.5 py-1 font-mono text-[11px] uppercase tracking-wider text-secondary">
            <ShieldCheck className="h-3.5 w-3.5 text-accent-secondary" aria-hidden="true" />
            Certified Power Hardware
          </div>
          <h1
            className="text-3xl font-bold tracking-tight text-primary sm:text-4xl lg:text-5xl leading-[1.08]"
            style={{ fontFamily: "var(--font-display, var(--font-sans))" }}
          >
            Precision power delivery for modern devices.
          </h1>
          <p className="max-w-lg text-sm leading-relaxed text-secondary">
            Authentic GaN wall chargers, 140W laptop power banks, E-Marker USB-C cables, and ANC
            earbuds — serial-verified with official replacement warranty.
          </p>
          <div className="flex flex-wrap items-center gap-3 pt-1">
            <Link
              href="/products"
              className="inline-flex h-10 items-center gap-2 rounded-md bg-accent px-5 text-sm font-medium text-accent-foreground hover:bg-accent-hover transition-colors"
            >
              Explore Hardware
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
            <Link
              href="/flash-sale"
              className="inline-flex h-10 items-center gap-2 rounded-md border border-border-strong bg-surface px-5 text-sm font-medium text-primary hover:bg-subtle transition-colors"
            >
              Flash Deals
            </Link>
          </div>
        </div>
        <div className="lg:col-span-6 relative aspect-[16/10] w-full bg-subtle border-t lg:border-t-0 lg:border-l border-border">
          <Image
            src="/images/products/hero-flagship.webp"
            alt="VoltGear Flagship Power Delivery Hardware"
            fill
            priority
            fetchPriority="high"
            sizes="(max-width: 1024px) 100vw, 50vw"
            className="object-cover"
          />
        </div>
      </div>
    </section>
  );
}
