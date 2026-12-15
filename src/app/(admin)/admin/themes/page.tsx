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
import { Button, useToast } from "@/components/ui";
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
    title: "Anker Nano II 65W GaN II 3-Port Fast Charger",
    brand: "Anker",
    price: "৳3,650",
    compare: "৳4,200",
    discount: "-13%",
    image: "/images/products/gan-charger-65w.webp",
  },
  {
    title: "Ugreen Nexode Magnetic 10000mAh Qi2 Power Bank",
    brand: "Ugreen",
    price: "৳4,150",
    compare: "৳4,800",
    discount: "-14%",
    image: "/images/products/magsafe-powerbank.webp",
  },
  {
    title: "Oraimo FreePods 4 Active Noise Cancelling Earbuds",
    brand: "Oraimo",
    price: "৳2,850",
    compare: "৳3,400",
    discount: "-16%",
    image: "/images/products/anc-earbuds.webp",
  },
  {
    title: "Anker 737 PowerCore 24K 140W Power Bank",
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

  const selectPreset = (presetId: StorefrontThemeId) => {
    const preset = THEME_PRESETS[presetId];
    setConfig({
      ...DEFAULT_THEME_CONFIG,
      activePreset: presetId,
      heroStyle: "apple-editorial",
      headerStyle: "minimal-glass",
      cardStyle: "studio-clean",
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
        description: `${THEME_PRESETS[safeThemeId(config.activePreset)].name} is now live.`,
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

  return (
    <CrudPageShell
      title="Theme Studio"
      description="Select a color palette below to preview your exact storefront homepage live, then publish."
      breadcrumbs={[{ label: "Admin", href: "/admin" }, { label: "Theme Studio" }]}
      actions={
        <>
          <Link href="/" target="_blank">
            <Button variant="outline" size="sm">
              Open Live Storefront
              <ExternalLink className="h-3.5 w-3.5" />
            </Button>
          </Link>
          <Button
            variant="outline"
            size="sm"
            onClick={() => selectPreset("stormy-morning")}
          >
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
          {/* 5 Designer Palette Selector Cards */}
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
                  <div className="grid grid-cols-4 h-20 w-full">
                    {preset.swatches.map((hex) => (
                      <div
                        key={hex}
                        style={{ backgroundColor: hex }}
                        className="flex items-end justify-center pb-1.5"
                      >
                        <span className="rounded bg-black/35 px-1 py-0.5 font-mono text-[8px] text-white">
                          {hex}
                        </span>
                      </div>
                    ))}
                  </div>
                  <div className="p-3 flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <div className="text-xs font-bold text-primary truncate">{preset.name}</div>
                      <div className="text-[10px] text-muted truncate">{preset.inspiration}</div>
                    </div>
                    {selected && (
                      <span className="inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-accent text-accent-foreground">
                        <Check className="h-3 w-3" />
                      </span>
                    )}
                  </div>
                </button>
              );
            })}
          </div>

          {/* FULL REAL STOREFRONT HOMEPAGE LIVE PREVIEW */}
          <div className="overflow-hidden rounded-lg border border-border-strong bg-surface shadow-sm">
            {/* Preview Browser Top Bar */}
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border bg-subtle/60 px-4 py-2.5">
              <div className="flex items-center gap-2">
                <span className="h-2.5 w-2.5 rounded-full bg-border-strong" />
                <span className="h-2.5 w-2.5 rounded-full bg-border-strong" />
                <span className="h-2.5 w-2.5 rounded-full bg-border-strong" />
                <span className="ml-2 font-mono text-[11px] text-muted">
                  Full Homepage Live Preview — {activePreset.name} ({previewMode === "dark" ? "Dark Mode" : "Light Mode"})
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
                  <Sun className="h-3 w-3" /> Light Mode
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
                  <Moon className="h-3 w-3" /> Dark Mode
                </button>
              </div>
            </div>

            {/* 100% Exact Homepage Structure with Live Applied Palette Tokens */}
            <div
              style={previewVars}
              data-radius={config.radiusPreset}
              className="bg-canvas text-primary transition-colors duration-200"
            >
              {/* Exact Navbar Mirror */}
              <div className="border-b border-border/80 bg-surface/95 px-6 h-16 flex items-center justify-between">
                <div className="inline-flex items-center gap-2.5">
                  <BrandIcon className="h-7 w-7" />
                  <span
                    className="text-[15px] font-bold tracking-tight text-primary"
                    style={{ fontFamily: "var(--font-display, var(--font-sans))" }}
                  >
                    Volt<span style={{ color: "var(--accent-secondary)" }}>Gear</span>
                  </span>
                </div>

                <div className="hidden md:flex items-center gap-1 text-[13px] font-medium">
                  <span className="rounded-md bg-subtle px-3 py-1.5 text-primary">Shop</span>
                  <span className="rounded-md px-3 py-1.5 text-secondary">Categories</span>
                  <span className="rounded-md px-3 py-1.5 text-accent-secondary">Flash Drop</span>
                  <span className="rounded-md px-3 py-1.5 text-secondary">Guides</span>
                  <span className="rounded-md px-3 py-1.5 text-secondary">Track Order</span>
                </div>

                <div className="flex items-center gap-2">
                  <span className="inline-flex h-8 w-8 items-center justify-center rounded-md text-secondary">
                    <Search className="h-4 w-4" />
                  </span>
                  <span className="text-xs font-medium text-secondary px-2">Sign In</span>
                  <span className="inline-flex h-8 items-center gap-1.5 rounded-md bg-accent px-3 text-xs font-medium text-accent-foreground">
                    <ShoppingBag className="h-3.5 w-3.5" />
                    <span className="font-mono">2</span>
                  </span>
                </div>
              </div>

              {/* Exact Homepage Content */}
              <div className="mx-auto max-w-6xl px-6 py-10 space-y-14">
                {/* 1. Exact Hero Showcase */}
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
                      active noise-cancelling audio — curated and serial-verified.
                    </p>
                    <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
                      <span className="inline-flex h-10 items-center gap-2 rounded-full bg-accent px-6 text-xs font-medium text-accent-foreground">
                        Shop Collection
                        <ArrowRight className="h-3.5 w-3.5" />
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

                {/* 2. Shop by Category */}
                <section className="space-y-4">
                  <div className="flex items-end justify-between">
                    <div>
                      <h3 className="text-base font-semibold tracking-tight text-primary">
                        Shop by Category
                      </h3>
                      <p className="text-xs text-muted">
                        Engineered accessories organized by hardware class
                      </p>
                    </div>
                    <span className="text-xs font-medium text-secondary">All categories →</span>
                  </div>
                  <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
                    {PREVIEW_CATEGORIES.map((cat) => (
                      <div
                        key={cat.name}
                        className="rounded-lg border border-border bg-surface p-3"
                      >
                        <div className="aspect-[4/3] overflow-hidden rounded-sm bg-subtle mb-2">
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src={cat.img}
                            alt={cat.name}
                            className="h-full w-full object-cover"
                          />
                        </div>
                        <div className="text-xs font-semibold text-primary truncate">{cat.name}</div>
                        <div className="font-mono text-[10px] text-muted">{cat.count}</div>
                      </div>
                    ))}
                  </div>
                </section>

                {/* 3. Flash Sale Strip */}
                <section className="rounded-lg border border-border-strong bg-surface p-5 space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-3">
                    <div className="flex items-center gap-2">
                      <Zap className="h-4 w-4 text-accent-secondary" />
                      <h3 className="text-base font-semibold text-primary">
                        Power Hardware Flash Drop
                      </h3>
                    </div>
                    <div className="flex items-center gap-1.5 font-mono text-xs text-primary">
                      <span className="rounded-sm border border-border-strong bg-canvas px-2 py-0.5">06D</span>
                      <span className="rounded-sm border border-border-strong bg-canvas px-2 py-0.5">14H</span>
                      <span className="rounded-sm border border-border-strong bg-canvas px-2 py-0.5">32M</span>
                    </div>
                  </div>

                  {/* 4. Product Cards Grid (Exact Studio Clean Structure) */}
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                    {PREVIEW_PRODUCTS.map((prod) => (
                      <div key={prod.title} className="flex flex-col">
                        <div className="relative aspect-[4/3] overflow-hidden rounded-lg bg-subtle">
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src={prod.image}
                            alt={prod.title}
                            className="h-full w-full object-cover"
                          />
                          <div className="absolute left-2.5 top-2.5 flex gap-1.5">
                            <span className="rounded-full bg-accent-secondary px-2 py-0.5 text-[10px] font-semibold text-white">
                              Flash
                            </span>
                            <span className="rounded-full bg-surface/90 px-2 py-0.5 text-[10px] font-semibold text-primary">
                              {prod.discount}
                            </span>
                          </div>
                          <span className="absolute bottom-2.5 right-2.5 inline-flex h-8 w-8 items-center justify-center rounded-full border border-border bg-surface text-primary shadow-xs">
                            <Plus className="h-4 w-4" />
                          </span>
                        </div>
                        <div className="pt-3">
                          <div className="text-[11px] font-medium text-muted">{prod.brand}</div>
                          <div className="mt-0.5 line-clamp-2 text-xs font-semibold text-primary">
                            {prod.title}
                          </div>
                          <div className="mt-1.5 flex items-baseline gap-2">
                            <span className="text-sm font-semibold text-primary tabular-nums">
                              {prod.price}
                            </span>
                            <span className="text-xs text-muted line-through tabular-nums">
                              {prod.compare}
                            </span>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </section>

                {/* 5. Authenticity & Warranty Bar */}
                <section className="grid grid-cols-1 gap-3 sm:grid-cols-3 rounded-lg border border-border bg-surface p-5">
                  <div className="flex items-start gap-3">
                    <ShieldCheck className="h-5 w-5 text-primary shrink-0 mt-0.5" />
                    <div>
                      <h4 className="text-xs font-semibold text-primary">Verified Official Warranty</h4>
                      <p className="mt-0.5 text-xs text-muted">
                        Serial-tracked invoices for fast replacement support.
                      </p>
                    </div>
                  </div>
                  <div className="flex items-start gap-3">
                    <Truck className="h-5 w-5 text-primary shrink-0 mt-0.5" />
                    <div>
                      <h4 className="text-xs font-semibold text-primary">Express Nationwide Courier</h4>
                      <p className="mt-0.5 text-xs text-muted">
                        Same-day Dhaka metro delivery and tracked nationwide shipping.
                      </p>
                    </div>
                  </div>
                  <div className="flex items-start gap-3">
                    <Headphones className="h-5 w-5 text-primary shrink-0 mt-0.5" />
                    <div>
                      <h4 className="text-xs font-semibold text-primary">Technical Spec Assistance</h4>
                      <p className="mt-0.5 text-xs text-muted">
                        Verified USB-C PD, PPS, and Qi2 compatibility guidance.
                      </p>
                    </div>
                  </div>
                </section>
              </div>

              {/* Footer Mirror */}
              <div className="border-t border-border bg-surface px-6 py-6 text-center text-[11px] text-muted">
                © {new Date().getFullYear()} VoltGear. Certified Mobile Hardware &amp; Official Warranty.
              </div>
            </div>
          </div>
        </div>
      )}
    </CrudPageShell>
  );
}
