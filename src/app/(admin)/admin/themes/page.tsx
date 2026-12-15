"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  Check,
  ExternalLink,
  RotateCcw,
  Sun,
  Moon,
  ShoppingBag,
  Search,
  Plus,
  ArrowRight,
  Zap,
  ShieldCheck,
  Truck,
  Headphones,
} from "lucide-react";
import { CrudPageShell } from "@/components/shared/CrudPageShell";
import { useSite } from "@/components/shared/SiteProvider";
import { BrandIcon } from "@/components/shared/BrandLogo";
import { Button, Badge, useToast } from "@/components/ui";
import {
  DEFAULT_THEME_CONFIG,
  STOREFRONT_THEME_LIST,
  StorefrontThemeConfig,
  StorefrontThemeId,
  THEME_PRESETS,
  paletteToCssVars,
  resolvePaletteForMode,
  safeThemeId,
} from "@/lib/themes";

const PREVIEW_CATEGORIES = [
  { name: "Fast Chargers", count: "2 items", img: "/images/products/gan-charger-65w.webp" },
  { name: "Power Banks", count: "2 items", img: "/images/products/magsafe-powerbank.webp" },
  { name: "Cables & Adapters", count: "1 item", img: "/images/products/usb-c-cable-100w.webp" },
  { name: "Audio & Earbuds", count: "1 item", img: "/images/products/anc-earbuds.webp" },
  { name: "USB-C Hubs", count: "1 item", img: "/images/products/usb-c-hub-9in1.webp" },
  { name: "Surge Protectors", count: "1 item", img: "/images/products/gan-power-strip.webp" },
];

const PREVIEW_PRODUCTS = [
  {
    title: "Anker Nano II 65W GaN Charger",
    brand: "Anker",
    price: "৳3,650",
    compare: "৳4,200",
    discount: "-13%",
    image: "/images/products/gan-charger-65w.webp",
  },
  {
    title: "Ugreen Qi2 MagSafe 10K Pack",
    brand: "Ugreen",
    price: "৳4,150",
    compare: "৳4,800",
    discount: "-14%",
    image: "/images/products/magsafe-powerbank.webp",
  },
  {
    title: "Oraimo FreePods 4 ANC",
    brand: "Oraimo",
    price: "৳2,850",
    compare: "৳3,400",
    discount: "-16%",
    image: "/images/products/anc-earbuds.webp",
  },
  {
    title: "Anker 737 PowerCore 140W",
    brand: "Anker",
    price: "৳12,900",
    compare: "৳14,500",
    discount: "-11%",
    image: "/images/products/powercore-140w.webp",
  },
];

export default function AdminThemeStudioPage() {
  const { toast } = useToast();
  const { applyThemeLive, refreshConfig } = useSite();

  const [config, setConfig] = useState<StorefrontThemeConfig>(DEFAULT_THEME_CONFIG);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [previewMode, setPreviewMode] = useState<"light" | "dark">("light");

  const loadTheme = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/settings", { cache: "no-store" });
      if (res.ok) {
        const d = await res.json();
        if (d.settings?.theme) {
          const loaded = d.settings.theme as StorefrontThemeConfig;
          setConfig({
            ...DEFAULT_THEME_CONFIG,
            ...loaded,
            activePreset: safeThemeId(loaded.activePreset),
          });
        }
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadTheme();
  }, [loadTheme]);

  // Clicking a theme applies BOTH its distinct layout architecture AND its designer palette!
  const selectPreset = (presetId: StorefrontThemeId) => {
    const preset = THEME_PRESETS[presetId];
    setConfig({
      activePreset: presetId,
      heroStyle: preset.defaultHeroStyle,
      headerStyle: preset.defaultHeaderStyle,
      cardStyle: preset.defaultCardStyle,
      density: preset.defaultDensity,
      radiusPreset: preset.defaultRadius,
      pageOverrides: {},
      lightOverrides: {},
      darkOverrides: {},
    });
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      const res = await fetch("/api/admin/settings", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ group: "theme", data: config }),
      });
      if (!res.ok) throw new Error("Failed to publish theme");
      applyThemeLive(config);
      await refreshConfig();
      toast({
        type: "success",
        title: "Theme published to Storefront",
        description: `${THEME_PRESETS[safeThemeId(config.activePreset)].name} layout & palette are now live.`,
      });
    } catch (err) {
      toast({
        type: "error",
        title: "Publish failed",
        description: err instanceof Error ? err.message : "Error",
      });
    } finally {
      setSaving(false);
    }
  };

  const activeId = safeThemeId(config.activePreset);
  const activePreset = THEME_PRESETS[activeId];
  const palette = useMemo(
    () => resolvePaletteForMode(config, activeId, previewMode),
    [config, activeId, previewMode]
  );
  const previewVars = useMemo(
    () => paletteToCssVars(palette, activePreset) as React.CSSProperties,
    [palette, activePreset]
  );

  const heroStyle = config.heroStyle || activePreset.defaultHeroStyle;
  const headerStyle = config.headerStyle || activePreset.defaultHeaderStyle;
  const cardStyle = config.cardStyle || activePreset.defaultCardStyle;

  return (
    <CrudPageShell
      title="Theme Studio"
      description="Each theme transforms the entire storefront layout (Navbar, Hero, Product Cards, Typography & Color System). Preview live below and publish."
      breadcrumbs={[{ label: "Admin", href: "/admin" }, { label: "Theme Studio" }]}
      actions={
        <>
          <Link href="/" target="_blank">
            <Button variant="outline" size="sm">
              Open Live Storefront
              <ExternalLink className="h-3.5 w-3.5" />
            </Button>
          </Link>
          <Button variant="outline" size="sm" onClick={() => selectPreset("stormy-morning")}>
            <RotateCcw className="h-3.5 w-3.5" />
            Reset Default
          </Button>
          <Button size="sm" loading={saving} onClick={handleSave}>
            Publish Theme
          </Button>
        </>
      }
    >
      {loading ? (
        <div className="h-96 rounded-lg border border-border bg-surface animate-pulse" />
      ) : (
        <div className="space-y-6">
          {/* 5 Complete Architecture + Palette Themes */}
          <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-5">
            {STOREFRONT_THEME_LIST.map((preset) => {
              const selected = activeId === preset.id;
              return (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => selectPreset(preset.id)}
                  className={`group flex flex-col overflow-hidden rounded-lg border text-left transition-all ${
                    selected
                      ? "border-accent ring-2 ring-accent/25 bg-surface shadow-sm"
                      : "border-border bg-surface hover:border-border-strong"
                  }`}
                >
                  <div className="grid grid-cols-4 h-16 w-full">
                    {preset.swatches.map((hex) => (
                      <div
                        key={hex}
                        style={{ backgroundColor: hex }}
                        className="flex items-end justify-center pb-1"
                      >
                        <span className="rounded bg-black/35 px-1 py-0.5 font-mono text-[8px] text-white">
                          {hex}
                        </span>
                      </div>
                    ))}
                  </div>
                  <div className="p-3 space-y-1.5 flex-1 flex flex-col">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold text-primary truncate">{preset.name}</span>
                      {selected && (
                        <span className="inline-flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-accent text-accent-foreground">
                          <Check className="h-2.5 w-2.5" />
                        </span>
                      )}
                    </div>
                    <div className="text-[10px] text-muted">{preset.inspiration}</div>
                    <div className="pt-1 mt-auto flex flex-wrap gap-1">
                      <Badge variant="neutral">{preset.defaultHeroStyle}</Badge>
                      <Badge variant="info">{preset.defaultCardStyle}</Badge>
                    </div>
                  </div>
                </button>
              );
            })}
          </div>

          {/* FULL REAL STOREFRONT HOMEPAGE LIVE PREVIEW */}
          <div className="overflow-hidden rounded-lg border border-border-strong bg-surface shadow-sm">
            {/* Browser Preview Bar */}
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border bg-subtle/60 px-4 py-2.5">
              <div className="flex items-center gap-2">
                <span className="h-2.5 w-2.5 rounded-full bg-border-strong" />
                <span className="h-2.5 w-2.5 rounded-full bg-border-strong" />
                <span className="h-2.5 w-2.5 rounded-full bg-border-strong" />
                <span className="ml-2 font-mono text-[11px] text-muted">
                  Live Design Preview — {activePreset.name} • Header: {headerStyle} • Hero: {heroStyle} • Cards: {cardStyle}
                </span>
              </div>
              <div className="inline-flex rounded-md border border-border bg-surface p-0.5">
                <button
                  type="button"
                  onClick={() => setPreviewMode("light")}
                  className={`inline-flex items-center gap-1 rounded-sm px-2.5 py-1 text-[11px] font-medium ${
                    previewMode === "light"
                      ? "bg-accent text-accent-foreground"
                      : "text-secondary hover:text-primary"
                  }`}
                >
                  <Sun className="h-3 w-3" /> Light
                </button>
                <button
                  type="button"
                  onClick={() => setPreviewMode("dark")}
                  className={`inline-flex items-center gap-1 rounded-sm px-2.5 py-1 text-[11px] font-medium ${
                    previewMode === "dark"
                      ? "bg-accent text-accent-foreground"
                      : "text-secondary hover:text-primary"
                  }`}
                >
                  <Moon className="h-3 w-3" /> Dark
                </button>
              </div>
            </div>

            {/* Live Storefront Canvas — Changes FULL Design per Theme */}
            <div
              style={previewVars}
              data-radius={config.radiusPreset}
              className="bg-canvas text-primary transition-colors duration-200"
            >
              {/* 1. THEME-AWARE NAVBAR */}
              <div className="border-b border-border/80 bg-surface/95">
                <div className="px-6 h-16 flex items-center justify-between">
                  {headerStyle === "centered-editorial" ? (
                    <>
                      <div className="hidden md:flex items-center gap-1 text-xs font-medium text-secondary">
                        <span className="rounded-md bg-subtle px-2.5 py-1 text-primary">Shop</span>
                        <span className="px-2.5 py-1">Categories</span>
                        <span className="px-2.5 py-1 text-accent-secondary">Flash Drop</span>
                      </div>
                      <div className="inline-flex items-center gap-2">
                        <BrandIcon className="h-7 w-7" />
                        <span
                          className="text-[15px] font-bold tracking-tight"
                          style={{ fontFamily: "var(--font-display, var(--font-sans))" }}
                        >
                          Volt<span style={{ color: "var(--accent-secondary)" }}>Gear</span>
                        </span>
                      </div>
                      <div className="flex items-center gap-2">
                        <Search className="h-4 w-4 text-secondary" />
                        <span className="inline-flex h-8 items-center gap-1.5 rounded-md bg-accent px-3 text-xs font-medium text-accent-foreground">
                          <ShoppingBag className="h-3.5 w-3.5" /> 2
                        </span>
                      </div>
                    </>
                  ) : (
                    <>
                      <div className="inline-flex items-center gap-2">
                        <BrandIcon className="h-7 w-7" />
                        <span
                          className="text-[15px] font-bold tracking-tight"
                          style={{ fontFamily: "var(--font-display, var(--font-sans))" }}
                        >
                          Volt<span style={{ color: "var(--accent-secondary)" }}>Gear</span>
                        </span>
                      </div>
                      <div className="hidden md:flex items-center gap-1 text-xs font-medium">
                        <span className="rounded-md bg-subtle px-3 py-1.5 text-primary">Shop</span>
                        <span className="px-3 py-1.5 text-secondary">Categories</span>
                        <span className="px-3 py-1.5 text-accent-secondary">Flash Drop</span>
                        <span className="px-3 py-1.5 text-secondary">Guides</span>
                        <span className="px-3 py-1.5 text-secondary">Track Order</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <Search className="h-4 w-4 text-secondary" />
                        <span className="text-xs text-secondary px-1.5">Sign In</span>
                        <span className="inline-flex h-8 items-center gap-1.5 rounded-md bg-accent px-3 text-xs font-medium text-accent-foreground">
                          <ShoppingBag className="h-3.5 w-3.5" /> 2
                        </span>
                      </div>
                    </>
                  )}
                </div>

                {headerStyle === "classic-two-row" && (
                  <div className="hidden md:flex items-center justify-between border-t border-border/70 bg-subtle/40 px-6 py-2 text-[11px] text-secondary">
                    <div className="flex gap-5">
                      <span>Fast Chargers</span>
                      <span>Power Banks</span>
                      <span>Cables &amp; Adapters</span>
                      <span>Audio &amp; Earbuds</span>
                      <span>USB-C Hubs</span>
                    </div>
                    <span className="font-mono text-accent-secondary">Power Hardware Flash Drop →</span>
                  </div>
                )}
              </div>

              {/* 2. THEME-AWARE HERO + CONTENT */}
              <div className="mx-auto max-w-6xl px-5 sm:px-6 py-8 sm:py-10 space-y-12">
                {/* Hero Variation A: Apple Editorial Centered */}
                {heroStyle === "apple-editorial" && (
                  <section className="space-y-7">
                    <div className="mx-auto max-w-2xl text-center space-y-4">
                      <div className="inline-flex items-center gap-2 rounded-full border border-border bg-surface px-3.5 py-1 text-[11px] font-medium text-secondary">
                        <span className="h-1.5 w-1.5 rounded-full bg-accent-secondary" />
                        GaN PD 3.1 Architecture • Official Warranty Hardware
                      </div>
                      <h2
                        className="text-3xl sm:text-4xl font-bold tracking-tight text-primary leading-[1.08]"
                        style={{ fontFamily: "var(--font-display, var(--font-sans))" }}
                      >
                        Engineered power for modern mobile hardware.
                      </h2>
                      <p className="mx-auto max-w-lg text-sm leading-relaxed text-secondary">
                        Authentic GaN chargers, 140W laptop power banks, E-Marker USB-C cables, and
                        ANC earbuds — curated and serial-verified.
                      </p>
                      <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
                        <span className="inline-flex h-10 items-center gap-2 rounded-full bg-accent px-6 text-xs font-medium text-accent-foreground">
                          Shop Collection <ArrowRight className="h-3.5 w-3.5" />
                        </span>
                        <span className="inline-flex h-10 items-center gap-2 rounded-full border border-border-strong bg-surface px-5 text-xs font-medium text-primary">
                          Explore Flash Drop
                        </span>
                      </div>
                    </div>
                    <div className="overflow-hidden rounded-lg border border-border bg-subtle">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src="/images/products/hero-flagship.webp"
                        alt="Hero Showcase"
                        className="aspect-[16/7] w-full object-cover"
                      />
                    </div>
                  </section>
                )}

                {/* Hero Variation B: Split Hardware Telemetry (Blue Eclipse) */}
                {heroStyle === "split-telemetry" && (
                  <section className="overflow-hidden rounded-lg border border-border bg-surface">
                    <div className="grid grid-cols-1 lg:grid-cols-12">
                      <div className="flex flex-col justify-center p-6 sm:p-8 lg:col-span-6 space-y-4">
                        <div className="inline-flex w-fit items-center gap-2 rounded-sm border border-border-strong bg-subtle px-2.5 py-1 font-mono text-[10px] uppercase tracking-wider text-secondary">
                          <ShieldCheck className="h-3.5 w-3.5 text-accent-secondary" />
                          Certified Power Hardware
                        </div>
                        <h2
                          className="text-3xl font-bold tracking-tight text-primary leading-[1.08]"
                          style={{ fontFamily: "var(--font-display, var(--font-sans))" }}
                        >
                          Precision power delivery for modern devices.
                        </h2>
                        <p className="text-xs sm:text-sm leading-relaxed text-secondary">
                          Authentic GaN wall chargers, 140W laptop power banks, and ANC earbuds with
                          serial-verified official warranty.
                        </p>
                        <div className="flex gap-2.5 pt-1">
                          <span className="inline-flex h-10 items-center gap-2 rounded-md bg-accent px-5 text-xs font-medium text-accent-foreground">
                            Explore Hardware <ArrowRight className="h-3.5 w-3.5" />
                          </span>
                          <span className="inline-flex h-10 items-center rounded-md border border-border-strong bg-surface px-4 text-xs font-medium text-primary">
                            Flash Deals
                          </span>
                        </div>
                      </div>
                      <div className="lg:col-span-6 bg-subtle border-t lg:border-t-0 lg:border-l border-border">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src="/images/products/hero-flagship.webp"
                          alt="Split Hero"
                          className="h-full w-full object-cover min-h-[240px]"
                        />
                      </div>
                    </div>
                  </section>
                )}

                {/* Hero Variation C: Luxury Asymmetric (Lush Forest / Chocolate Truffle) */}
                {heroStyle === "luxury-asymmetric" && (
                  <section className="grid grid-cols-1 gap-8 lg:grid-cols-12 items-center">
                    <div className="lg:col-span-5 space-y-5">
                      <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-muted">
                        Collection 04 — Mobile Power
                      </p>
                      <h2
                        className="text-3xl sm:text-4xl font-semibold tracking-tight text-primary leading-[1.1]"
                        style={{ fontFamily: "var(--font-display, var(--font-sans))" }}
                      >
                        Quietly refined charging essentials.
                      </h2>
                      <p className="text-sm leading-relaxed text-secondary">
                        Thoughtfully selected GaN adapters, magnetic power packs, and braided
                        interconnects built for daily carry.
                      </p>
                      <div className="flex items-center gap-4 pt-1">
                        <span className="inline-flex h-10 items-center gap-2 rounded-md bg-accent px-5 text-xs font-medium text-accent-foreground">
                          Explore Catalog <ArrowRight className="h-3.5 w-3.5" />
                        </span>
                        <span className="text-xs font-medium text-primary underline underline-offset-4">
                          Browse Categories
                        </span>
                      </div>
                    </div>
                    <div className="lg:col-span-7 overflow-hidden rounded-lg border border-border bg-subtle">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src="/images/products/hero-flagship.webp"
                        alt="Editorial Hero"
                        className="aspect-[16/9] w-full object-cover"
                      />
                    </div>
                  </section>
                )}

                {/* Hero Variation D: Swiss Industrial Grid (Chili Editorial) */}
                {heroStyle === "swiss-grid" && (
                  <section className="border border-border-strong bg-surface">
                    <div className="grid grid-cols-1 lg:grid-cols-12">
                      <div className="p-6 sm:p-8 lg:col-span-6 flex flex-col justify-between border-b lg:border-b-0 lg:border-r border-border-strong space-y-5">
                        <div className="flex items-center justify-between font-mono text-[10px] uppercase tracking-widest text-muted">
                          <span>SPEC // VG-2026</span>
                          <span className="text-accent-secondary">PD 3.1 / 140W</span>
                        </div>
                        <div className="space-y-2.5">
                          <h2
                            className="text-2xl sm:text-3xl font-bold uppercase tracking-tight text-primary leading-[1.06]"
                            style={{ fontFamily: "var(--font-display, var(--font-sans))" }}
                          >
                            Precision Power &amp; Mobile Hardware.
                          </h2>
                          <p className="text-xs text-secondary leading-relaxed">
                            Industrial-grade GaN semiconductors, E-Marker copper cabling, and
                            verified acoustic hardware.
                          </p>
                        </div>
                        <div className="flex gap-2">
                          <span className="inline-flex h-9 items-center gap-2 bg-accent px-4 text-[11px] font-mono uppercase tracking-wider text-accent-foreground">
                            Catalog [08] <ArrowRight className="h-3.5 w-3.5" />
                          </span>
                          <span className="inline-flex h-9 items-center border border-border-strong px-4 text-[11px] font-mono uppercase tracking-wider text-primary">
                            Flash Drop
                          </span>
                        </div>
                      </div>
                      <div className="lg:col-span-6 bg-subtle">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src="/images/products/hero-flagship.webp"
                          alt="Swiss Hero"
                          className="h-full w-full object-cover min-h-[240px]"
                        />
                      </div>
                    </div>
                    <div className="grid grid-cols-2 sm:grid-cols-4 border-t border-border-strong divide-x divide-border-strong font-mono text-[11px]">
                      {[
                        { k: "01 / OUTPUT", v: "140W MAX PD" },
                        { k: "02 / VERIFIED", v: "100% SEALED" },
                        { k: "03 / WARRANTY", v: "UP TO 18 MO" },
                        { k: "04 / DISPATCH", v: "24H DHAKA" },
                      ].map((m) => (
                        <div key={m.k} className="p-3">
                          <div className="text-[9px] text-muted">{m.k}</div>
                          <div className="mt-0.5 font-semibold text-primary">{m.v}</div>
                        </div>
                      ))}
                    </div>
                  </section>
                )}

                {/* Categories Row */}
                <section className="space-y-3.5">
                  <div className="flex items-end justify-between">
                    <div>
                      <h3 className="text-base font-semibold text-primary">Shop by Category</h3>
                      <p className="text-xs text-muted">Hardware organized by device class</p>
                    </div>
                    <span className="text-xs font-medium text-secondary">All categories →</span>
                  </div>
                  <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
                    {PREVIEW_CATEGORIES.map((cat) => (
                      <div key={cat.name} className="rounded-lg border border-border bg-surface p-2.5">
                        <div className="aspect-[4/3] overflow-hidden rounded-sm bg-subtle mb-2">
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img src={cat.img} alt={cat.name} className="h-full w-full object-cover" />
                        </div>
                        <div className="text-xs font-semibold text-primary truncate">{cat.name}</div>
                        <div className="font-mono text-[10px] text-muted">{cat.count}</div>
                      </div>
                    ))}
                  </div>
                </section>

                {/* Theme-Aware Product Grid (Always 2 columns on mobile!) */}
                <section className="space-y-4">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <Zap className="h-4 w-4 text-accent-secondary" />
                      <h3 className="text-base font-semibold text-primary">Featured Hardware</h3>
                    </div>
                    <span className="text-xs text-secondary">2-col mobile • 4-col desktop</span>
                  </div>

                  <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
                    {PREVIEW_PRODUCTS.map((prod) => {
                      if (cardStyle === "studio-clean") {
                        return (
                          <div key={prod.title} className="flex flex-col">
                            <div className="relative aspect-[4/3] overflow-hidden rounded-lg bg-subtle">
                              {/* eslint-disable-next-line @next/next/no-img-element */}
                              <img src={prod.image} alt={prod.title} className="h-full w-full object-cover" />
                              <span className="absolute left-2 top-2 rounded-full bg-surface/90 px-2 py-0.5 text-[10px] font-semibold text-primary">
                                {prod.discount}
                              </span>
                              <span className="absolute bottom-2 right-2 inline-flex h-7 w-7 items-center justify-center rounded-full border border-border bg-surface text-primary">
                                <Plus className="h-3.5 w-3.5" />
                              </span>
                            </div>
                            <div className="pt-2.5">
                              <div className="text-[10px] font-medium text-muted">{prod.brand}</div>
                              <div className="mt-0.5 line-clamp-2 text-xs font-semibold text-primary">{prod.title}</div>
                              <div className="mt-1 flex items-baseline gap-1.5">
                                <span className="text-xs sm:text-sm font-semibold text-primary tabular-nums">{prod.price}</span>
                                <span className="text-[10px] text-muted line-through tabular-nums">{prod.compare}</span>
                              </div>
                            </div>
                          </div>
                        );
                      }

                      if (cardStyle === "editorial-airy") {
                        return (
                          <div key={prod.title} className="flex flex-col rounded-lg border border-border/80 bg-surface p-2.5 text-center">
                            <div className="aspect-[4/3] overflow-hidden rounded-md bg-subtle">
                              {/* eslint-disable-next-line @next/next/no-img-element */}
                              <img src={prod.image} alt={prod.title} className="h-full w-full object-cover" />
                            </div>
                            <div className="pt-3 flex-1 flex flex-col">
                              <span className="font-mono text-[9px] uppercase tracking-widest text-muted">{prod.brand}</span>
                              <div className="mt-1 line-clamp-2 text-xs font-medium text-primary">{prod.title}</div>
                              <div className="mt-auto pt-2 text-xs sm:text-sm font-semibold text-primary tabular-nums">{prod.price}</div>
                              <span className="mt-2 block w-full rounded-md border border-border-strong py-1.5 text-[11px] font-medium text-primary">
                                Add to Bag
                              </span>
                            </div>
                          </div>
                        );
                      }

                      if (cardStyle === "retail-bold") {
                        return (
                          <div key={prod.title} className="flex flex-col overflow-hidden rounded-lg border border-border bg-surface shadow-xs">
                            <div className="relative aspect-[4/3] overflow-hidden bg-subtle">
                              {/* eslint-disable-next-line @next/next/no-img-element */}
                              <img src={prod.image} alt={prod.title} className="h-full w-full object-cover" />
                              <span className="absolute left-2 top-2 rounded-sm bg-accent-secondary px-1.5 py-0.5 text-[10px] font-bold text-white">
                                {prod.discount}
                              </span>
                            </div>
                            <div className="p-2.5 sm:p-3 flex-1 flex flex-col">
                              <div className="text-[10px] font-semibold uppercase text-accent-secondary">{prod.brand}</div>
                              <div className="mt-0.5 line-clamp-2 text-xs font-semibold text-primary">{prod.title}</div>
                              <div className="mt-auto pt-2 space-y-2">
                                <div className="text-sm font-bold text-primary tabular-nums">{prod.price}</div>
                                <span className="flex h-8 w-full items-center justify-center gap-1 rounded-md bg-accent text-[11px] font-semibold text-accent-foreground">
                                  <ShoppingBag className="h-3 w-3" /> Add
                                </span>
                              </div>
                            </div>
                          </div>
                        );
                      }

                      // spec-bordered
                      return (
                        <div key={prod.title} className="flex flex-col overflow-hidden rounded-lg border border-border bg-surface">
                          <div className="relative aspect-[4/3] overflow-hidden bg-subtle">
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img src={prod.image} alt={prod.title} className="h-full w-full object-cover" />
                          </div>
                          <div className="p-2.5 sm:p-3 flex-1 flex flex-col">
                            <div className="font-mono text-[9px] uppercase tracking-wider text-muted">{prod.brand} • WARRANTY</div>
                            <div className="mt-1 line-clamp-2 text-xs font-semibold text-primary">{prod.title}</div>
                            <div className="mt-auto pt-2.5 flex items-center justify-between border-t border-border/60">
                              <span className="text-xs sm:text-sm font-semibold text-primary tabular-nums">{prod.price}</span>
                              <span className="rounded-md border border-border-strong px-2 py-1 text-[10px] font-medium text-primary">
                                Add
                              </span>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </section>

                {/* Warranty Bar */}
                <section className="grid grid-cols-1 gap-3 sm:grid-cols-3 rounded-lg border border-border bg-surface p-4">
                  <div className="flex items-start gap-2.5">
                    <ShieldCheck className="h-4 w-4 text-primary shrink-0 mt-0.5" />
                    <div className="text-xs">
                      <div className="font-semibold text-primary">Verified Official Warranty</div>
                      <div className="text-muted">Serial-tracked invoices.</div>
                    </div>
                  </div>
                  <div className="flex items-start gap-2.5">
                    <Truck className="h-4 w-4 text-primary shrink-0 mt-0.5" />
                    <div className="text-xs">
                      <div className="font-semibold text-primary">Express Courier</div>
                      <div className="text-muted">Same-day Dhaka dispatch.</div>
                    </div>
                  </div>
                  <div className="flex items-start gap-2.5">
                    <Headphones className="h-4 w-4 text-primary shrink-0 mt-0.5" />
                    <div className="text-xs">
                      <div className="font-semibold text-primary">Spec Assistance</div>
                      <div className="text-muted">PD 3.1 &amp; Qi2 guidance.</div>
                    </div>
                  </div>
                </section>
              </div>
            </div>
          </div>
        </div>
      )}
    </CrudPageShell>
  );
}
