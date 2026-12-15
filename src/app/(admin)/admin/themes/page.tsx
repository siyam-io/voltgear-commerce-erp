"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  Check,
  ExternalLink,
  RotateCcw,
  Sun,
  Moon,
  Layout,
  Sliders,
  Globe,
  ShoppingBag,
  Search,
  Plus,
} from "lucide-react";
import { CrudPageShell } from "@/components/shared/CrudPageShell";
import { useSite } from "@/components/shared/SiteProvider";
import { Button, Select, Badge, Tabs, useToast } from "@/components/ui";
import {
  DEFAULT_THEME_CONFIG,
  HeroLayoutStyle,
  HeaderLayoutStyle,
  ProductCardLayoutStyle,
  STOREFRONT_PAGE_ROUTES,
  STOREFRONT_THEME_LIST,
  StorefrontThemeConfig,
  StorefrontThemeId,
  THEME_PRESETS,
  ThemeColorPalette,
  UiDensity,
  resolvePaletteForMode,
  safeThemeId,
} from "@/lib/themes";

const COLOR_TOKEN_FIELDS: Array<{ key: keyof ThemeColorPalette; label: string; group: string }> = [
  { key: "bgCanvas", label: "Page Canvas", group: "Surfaces" },
  { key: "bgSurface", label: "Card / Surface", group: "Surfaces" },
  { key: "bgSubtle", label: "Subtle / Image Well", group: "Surfaces" },
  { key: "bgElevated", label: "Elevated / Popover", group: "Surfaces" },
  { key: "textPrimary", label: "Primary Text", group: "Typography" },
  { key: "textSecondary", label: "Secondary Text", group: "Typography" },
  { key: "textMuted", label: "Muted Label", group: "Typography" },
  { key: "borderDefault", label: "Hairline Border", group: "Borders" },
  { key: "borderStrong", label: "Strong Border", group: "Borders" },
  { key: "accentPrimary", label: "Primary Button / CTA", group: "Brand & Buttons" },
  { key: "accentPrimaryHover", label: "Primary Button Hover", group: "Brand & Buttons" },
  { key: "accentForeground", label: "Button Text", group: "Brand & Buttons" },
  { key: "accentSecondary", label: "Highlight / Accent", group: "Brand & Buttons" },
  { key: "statusSuccess", label: "Success Badge", group: "Status" },
  { key: "statusWarning", label: "Warning / Flash", group: "Status" },
  { key: "statusDanger", label: "Danger / Error", group: "Status" },
];

const PREVIEW_PRODUCTS = [
  {
    title: "Anker Nano II 65W GaN Charger",
    brand: "Anker",
    price: "৳3,650",
    image: "/images/products/gan-charger-65w.webp",
  },
  {
    title: "Ugreen Qi2 MagSafe 10K Pack",
    brand: "Ugreen",
    price: "৳4,150",
    image: "/images/products/magsafe-powerbank.webp",
  },
  {
    title: "Oraimo FreePods 4 ANC",
    brand: "Oraimo",
    price: "৳2,850",
    image: "/images/products/anc-earbuds.webp",
  },
];

export default function AdminThemeStudioPage() {
  const { toast } = useToast();
  const { applyThemeLive, refreshConfig } = useSite();

  const [config, setConfig] = useState<StorefrontThemeConfig>(DEFAULT_THEME_CONFIG);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [activeTab, setActiveTab] = useState("presets");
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
    setConfig((prev) => ({
      ...prev,
      activePreset: presetId,
      heroStyle: preset.defaultHeroStyle,
      headerStyle: preset.defaultHeaderStyle,
      cardStyle: preset.defaultCardStyle,
      density: preset.defaultDensity,
      radiusPreset: preset.defaultRadius,
      lightOverrides: {},
      darkOverrides: {},
    }));
  };

  const updateColorToken = (key: keyof ThemeColorPalette, value: string) => {
    setConfig((prev) => {
      if (previewMode === "dark") {
        return { ...prev, darkOverrides: { ...prev.darkOverrides, [key]: value } };
      }
      return { ...prev, lightOverrides: { ...prev.lightOverrides, [key]: value } };
    });
  };

  const resetCurrentModeColors = () => {
    setConfig((prev) =>
      previewMode === "dark"
        ? { ...prev, darkOverrides: {} }
        : { ...prev, lightOverrides: {} }
    );
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      const res = await fetch("/api/admin/settings", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ group: "theme", data: config }),
      });
      if (!res.ok) throw new Error("Failed to publish storefront theme");
      applyThemeLive(config);
      await refreshConfig();
      toast({
        type: "success",
        title: "Storefront theme published",
        description: `Active preset: ${THEME_PRESETS[safeThemeId(config.activePreset)].name}`,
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

  const activePresetDef = THEME_PRESETS[safeThemeId(config.activePreset)];
  const p = resolvePaletteForMode(config, safeThemeId(config.activePreset), previewMode);
  const rad =
    config.radiusPreset === "sharp" ? "3px" : config.radiusPreset === "rounded" ? "12px" : "6px";

  return (
    <CrudPageShell
      title="Storefront Theme Studio"
      description="Preview real storefront UI live before publishing. Choose from 5 designer palettes, customize Light/Dark tokens, or assign per-page themes."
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
            onClick={() => setConfig(DEFAULT_THEME_CONFIG)}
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
      <Tabs
        activeTab={activeTab}
        onChange={setActiveTab}
        tabs={[
          { id: "presets", label: "5 Designer Themes & Live UI Preview", icon: <Layout className="h-3.5 w-3.5" /> },
          { id: "colors", label: "Full Color Token Editor (Light & Dark)", icon: <Sliders className="h-3.5 w-3.5" /> },
          { id: "pages", label: "Per-Page Theme Mapper", icon: <Globe className="h-3.5 w-3.5" /> },
        ]}
      />

      {loading ? (
        <div className="h-72 rounded-lg border border-border bg-surface animate-pulse" />
      ) : (
        <>
          {/* REAL LIVE INTERACTIVE STOREFRONT UI PREVIEW (Visible on Presets & Color Editor!) */}
          {(activeTab === "presets" || activeTab === "colors") && (
            <div className="overflow-hidden rounded-lg border border-border-strong bg-surface shadow-sm">
              {/* Browser Chrome Bar */}
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border bg-subtle/60 px-4 py-2.5">
                <div className="flex items-center gap-2">
                  <span className="h-2.5 w-2.5 rounded-full bg-border-strong" />
                  <span className="h-2.5 w-2.5 rounded-full bg-border-strong" />
                  <span className="h-2.5 w-2.5 rounded-full bg-border-strong" />
                  <span className="ml-2 font-mono text-[11px] text-muted">
                    Live Storefront Preview — {activePresetDef.name} ({config.heroStyle} / {config.cardStyle})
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

              {/* Actual Rendered Storefront UI Stage */}
              <div
                style={{
                  backgroundColor: p.bgCanvas,
                  color: p.textPrimary,
                  fontFamily: activePresetDef.fontBody,
                }}
                className="transition-colors duration-200"
              >
                {/* Live Mini Navbar */}
                <div
                  style={{
                    backgroundColor: p.bgSurface,
                    borderBottom: `1px solid ${p.borderDefault}`,
                  }}
                  className="flex items-center justify-between px-5 py-3"
                >
                  {config.headerStyle === "centered-editorial" ? (
                    <>
                      <div className="flex gap-4 text-[11px] font-medium" style={{ color: p.textSecondary }}>
                        <span>Shop</span>
                        <span>Categories</span>
                        <span style={{ color: p.accentSecondary }}>Flash Drop</span>
                      </div>
                      <div className="text-xs font-bold tracking-tight" style={{ fontFamily: activePresetDef.fontDisplay }}>
                        Volt<span style={{ color: p.accentSecondary }}>Gear</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <Search className="h-3.5 w-3.5" style={{ color: p.textMuted }} />
                        <span
                          style={{
                            backgroundColor: p.accentPrimary,
                            color: p.accentForeground,
                            borderRadius: rad,
                          }}
                          className="inline-flex items-center gap-1 px-2.5 py-1 text-[10px] font-semibold"
                        >
                          <ShoppingBag className="h-3 w-3" /> 2
                        </span>
                      </div>
                    </>
                  ) : (
                    <>
                      <div className="text-xs font-bold tracking-tight" style={{ fontFamily: activePresetDef.fontDisplay }}>
                        Volt<span style={{ color: p.accentSecondary }}>Gear</span>
                      </div>
                      <div className="hidden sm:flex gap-4 text-[11px] font-medium" style={{ color: p.textSecondary }}>
                        <span style={{ color: p.textPrimary }}>Shop</span>
                        <span>Categories</span>
                        <span style={{ color: p.accentSecondary }}>Flash Drop</span>
                        <span>Guides</span>
                      </div>
                      <div className="flex items-center gap-2.5">
                        <Search className="h-3.5 w-3.5" style={{ color: p.textMuted }} />
                        <span className="text-[11px]" style={{ color: p.textSecondary }}>Sign In</span>
                        <span
                          style={{
                            backgroundColor: p.accentPrimary,
                            color: p.accentForeground,
                            borderRadius: rad,
                          }}
                          className="inline-flex items-center gap-1 px-2.5 py-1 text-[10px] font-semibold"
                        >
                          <ShoppingBag className="h-3 w-3" /> 2
                        </span>
                      </div>
                    </>
                  )}
                </div>

                {/* Live Mini Hero + Product Grid */}
                <div className="p-5 sm:p-6 space-y-6">
                  {config.heroStyle === "apple-editorial" ? (
                    <div className="grid grid-cols-1 md:grid-cols-12 gap-5 items-center">
                      <div className="md:col-span-5 space-y-2.5">
                        <span
                          style={{
                            backgroundColor: p.bgSurface,
                            borderColor: p.borderDefault,
                            color: p.textSecondary,
                          }}
                          className="inline-block rounded-full border px-2.5 py-0.5 text-[10px] font-medium"
                        >
                          GaN PD 3.1 • Certified Hardware
                        </span>
                        <h3
                          className="text-xl sm:text-2xl font-bold leading-tight tracking-tight"
                          style={{ fontFamily: activePresetDef.fontDisplay }}
                        >
                          Engineered power for modern mobile hardware.
                        </h3>
                        <p className="text-xs leading-relaxed" style={{ color: p.textSecondary }}>
                          Studio-grade chargers, 140W power banks &amp; ANC audio with official warranty.
                        </p>
                        <div className="flex gap-2 pt-1">
                          <span
                            style={{
                              backgroundColor: p.accentPrimary,
                              color: p.accentForeground,
                              borderRadius: "999px",
                            }}
                            className="px-4 py-1.5 text-[11px] font-medium"
                          >
                            Shop Collection
                          </span>
                          <span
                            style={{
                              backgroundColor: p.bgSurface,
                              borderColor: p.borderStrong,
                              color: p.textPrimary,
                              borderRadius: "999px",
                            }}
                            className="border px-3.5 py-1.5 text-[11px] font-medium"
                          >
                            Flash Drop
                          </span>
                        </div>
                      </div>
                      <div
                        style={{ borderRadius: rad, borderColor: p.borderDefault, backgroundColor: p.bgSubtle }}
                        className="md:col-span-7 overflow-hidden border"
                      >
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src="/images/products/hero-flagship.webp"
                          alt="Hero Preview"
                          className="h-44 w-full object-cover"
                        />
                      </div>
                    </div>
                  ) : (
                    <div
                      style={{
                        backgroundColor: p.bgSurface,
                        borderColor: p.borderStrong,
                        borderRadius: rad,
                      }}
                      className="grid grid-cols-1 md:grid-cols-12 overflow-hidden border"
                    >
                      <div className="md:col-span-6 p-5 flex flex-col justify-center space-y-2.5">
                        <span
                          className="font-mono text-[10px] uppercase tracking-widest"
                          style={{ color: p.accentSecondary }}
                        >
                          {activePresetDef.name} // {config.heroStyle}
                        </span>
                        <h3
                          className="text-xl font-bold leading-tight"
                          style={{ fontFamily: activePresetDef.fontDisplay }}
                        >
                          Precision power for everyday carry.
                        </h3>
                        <p className="text-xs" style={{ color: p.textSecondary }}>
                          Authentic Anker, Ugreen, Baseus &amp; Oraimo hardware with serial warranty.
                        </p>
                        <div className="pt-1">
                          <span
                            style={{
                              backgroundColor: p.accentPrimary,
                              color: p.accentForeground,
                              borderRadius: rad,
                            }}
                            className="inline-block px-4 py-1.5 text-[11px] font-semibold"
                          >
                            Explore Hardware →
                          </span>
                        </div>
                      </div>
                      <div className="md:col-span-6" style={{ backgroundColor: p.bgSubtle }}>
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src="/images/products/hero-flagship.webp"
                          alt="Hero Preview"
                          className="h-44 w-full object-cover"
                        />
                      </div>
                    </div>
                  )}

                  {/* Live 3-Product Preview Grid */}
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                    {PREVIEW_PRODUCTS.map((item) => (
                      <div
                        key={item.title}
                        style={{
                          backgroundColor:
                            config.cardStyle === "studio-clean" ? "transparent" : p.bgSurface,
                          border:
                            config.cardStyle === "studio-clean"
                              ? "none"
                              : `1px solid ${p.borderDefault}`,
                          borderRadius: rad,
                        }}
                        className="overflow-hidden flex flex-col"
                      >
                        <div
                          style={{ backgroundColor: p.bgSubtle, borderRadius: rad }}
                          className="relative aspect-[4/3] overflow-hidden"
                        >
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src={item.image}
                            alt={item.title}
                            className="h-full w-full object-cover"
                          />
                          {config.cardStyle === "studio-clean" && (
                            <span
                              style={{
                                backgroundColor: p.bgSurface,
                                color: p.textPrimary,
                                borderColor: p.borderDefault,
                              }}
                              className="absolute bottom-2 right-2 inline-flex h-7 w-7 items-center justify-center rounded-full border shadow-xs"
                            >
                              <Plus className="h-3.5 w-3.5" />
                            </span>
                          )}
                        </div>
                        <div className={config.cardStyle === "studio-clean" ? "pt-2.5" : "p-3"}>
                          <div className="text-[10px] font-mono uppercase" style={{ color: p.textMuted }}>
                            {item.brand}
                          </div>
                          <div className="text-xs font-semibold truncate mt-0.5">{item.title}</div>
                          <div className="mt-1.5 flex items-center justify-between">
                            <span className="text-xs font-bold tabular-nums">{item.price}</span>
                            {config.cardStyle !== "studio-clean" && (
                              <span
                                style={{
                                  backgroundColor: p.accentPrimary,
                                  color: p.accentForeground,
                                  borderRadius: rad,
                                }}
                                className="px-2.5 py-0.5 text-[10px] font-semibold"
                              >
                                Add
                              </span>
                            )}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* TAB 1: 5 DESIGNER PALETTE CARDS + LAYOUT OVERRIDES */}
          {activeTab === "presets" && (
            <div className="space-y-6">
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-5">
                {STOREFRONT_THEME_LIST.map((preset) => {
                  const selected = safeThemeId(config.activePreset) === preset.id;
                  return (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() => selectPreset(preset.id)}
                      className={`group flex flex-col overflow-hidden rounded-lg border text-left transition-all ${
                        selected
                          ? "border-accent ring-2 ring-accent/25 bg-surface"
                          : "border-border bg-surface hover:border-border-strong"
                      }`}
                    >
                      {/* Crisp 4-Swatch Designer Palette Strip (matching uploaded palette cards) */}
                      <div className="grid grid-cols-4 h-24 w-full">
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

                      <div className="p-3.5 flex-1 flex flex-col space-y-1.5">
                        <div className="flex items-center justify-between gap-1">
                          <span className="text-xs font-bold text-primary">{preset.name}</span>
                          {selected && (
                            <span className="inline-flex h-4 w-4 items-center justify-center rounded-full bg-accent text-accent-foreground">
                              <Check className="h-2.5 w-2.5" />
                            </span>
                          )}
                        </div>
                        <p className="text-[11px] text-secondary leading-snug">{preset.tagline}</p>
                        <div className="pt-1.5 mt-auto">
                          <Badge variant="neutral">{preset.inspiration}</Badge>
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>

              {/* Structural Layout Controls */}
              <div className="rounded-lg border border-border bg-surface p-5 space-y-4">
                <div>
                  <h3 className="text-sm font-semibold text-primary">
                    Structural Layout Overrides
                  </h3>
                  <p className="text-xs text-muted">
                    Mix and match Hero architecture, Header navigation, Product Card geometry, and Radius — reflected live in the preview above.
                  </p>
                </div>
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
                  <Select
                    label="Hero Layout"
                    value={config.heroStyle}
                    onChange={(e) =>
                      setConfig({ ...config, heroStyle: e.target.value as HeroLayoutStyle })
                    }
                    options={[
                      { value: "apple-editorial", label: "Apple Editorial Center" },
                      { value: "split-telemetry", label: "Split Hardware Showcase" },
                      { value: "luxury-asymmetric", label: "Editorial Asymmetric" },
                      { value: "swiss-grid", label: "Swiss Industrial Grid" },
                      { value: "retail-showcase", label: "Retail Conversion Banner" },
                    ]}
                  />
                  <Select
                    label="Header Navigation"
                    value={config.headerStyle}
                    onChange={(e) =>
                      setConfig({ ...config, headerStyle: e.target.value as HeaderLayoutStyle })
                    }
                    options={[
                      { value: "minimal-glass", label: "Minimal Single-Row" },
                      { value: "classic-two-row", label: "Two-Row with Categories" },
                      { value: "centered-editorial", label: "Centered Brand Editorial" },
                    ]}
                  />
                  <Select
                    label="Product Card Design"
                    value={config.cardStyle}
                    onChange={(e) =>
                      setConfig({ ...config, cardStyle: e.target.value as ProductCardLayoutStyle })
                    }
                    options={[
                      { value: "studio-clean", label: "Studio Clean (Apple)" },
                      { value: "spec-bordered", label: "Spec Bordered (Anker)" },
                      { value: "editorial-airy", label: "Editorial Airy (Bellroy)" },
                      { value: "retail-bold", label: "Retail Bold CTA" },
                    ]}
                  />
                  <Select
                    label="Border Radius"
                    value={config.radiusPreset}
                    onChange={(e) =>
                      setConfig({
                        ...config,
                        radiusPreset: e.target.value as "sharp" | "balanced" | "rounded",
                      })
                    }
                    options={[
                      { value: "sharp", label: "Sharp (2px–4px)" },
                      { value: "balanced", label: "Balanced (4px–10px)" },
                      { value: "rounded", label: "Rounded (6px–16px)" },
                    ]}
                  />
                  <Select
                    label="Spacing Density"
                    value={config.density}
                    onChange={(e) =>
                      setConfig({ ...config, density: e.target.value as UiDensity })
                    }
                    options={[
                      { value: "compact", label: "Compact" },
                      { value: "comfortable", label: "Comfortable" },
                      { value: "spacious", label: "Spacious" },
                    ]}
                  />
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: GRANULAR LIGHT & DARK COLOR TOKEN EDITOR */}
          {activeTab === "colors" && (
            <div className="rounded-lg border border-border bg-surface p-5 space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-4">
                <div>
                  <h2 className="text-sm font-semibold text-primary">
                    Editing {previewMode === "dark" ? "Dark Mode" : "Light Mode"} Color Tokens — {activePresetDef.name}
                  </h2>
                  <p className="text-xs text-muted">
                    Adjust any token below and watch the live storefront preview above update instantly.
                  </p>
                </div>
                <Button variant="outline" size="sm" onClick={resetCurrentModeColors}>
                  Reset {previewMode} colors
                </Button>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                {COLOR_TOKEN_FIELDS.map((field) => {
                  const val = p[field.key];
                  return (
                    <div
                      key={field.key}
                      className="flex items-center justify-between gap-3 rounded-md border border-border bg-canvas p-3"
                    >
                      <div className="min-w-0">
                        <div className="text-[10px] font-mono uppercase text-muted">
                          {field.group}
                        </div>
                        <div className="text-xs font-medium text-primary truncate">
                          {field.label}
                        </div>
                        <div className="font-mono text-[11px] text-secondary">{val}</div>
                      </div>
                      <input
                        type="color"
                        value={val.startsWith("#") ? val : "#384959"}
                        onChange={(e) => updateColorToken(field.key, e.target.value)}
                        className="h-9 w-11 shrink-0 cursor-pointer rounded-sm border border-border-strong bg-surface p-0.5"
                      />
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* TAB 3: PER-PAGE THEME OVERRIDE MAPPER */}
          {activeTab === "pages" && (
            <div className="rounded-lg border border-border bg-surface p-5 space-y-4">
              <div>
                <h2 className="text-sm font-semibold text-primary">
                  Per-Page Storefront Theme Overrides
                </h2>
                <p className="text-xs text-muted">
                  Assign a distinct palette to individual storefront routes (e.g. Chili Editorial on Flash Sale, Lush Forest on Blog).
                </p>
              </div>
              <div className="divide-y divide-border rounded-md border border-border">
                {STOREFRONT_PAGE_ROUTES.map((route) => {
                  const assigned = config.pageOverrides[route.path] || "";
                  return (
                    <div
                      key={route.path}
                      className="flex flex-col gap-2 p-3.5 sm:flex-row sm:items-center sm:justify-between"
                    >
                      <div>
                        <div className="text-xs font-semibold text-primary">{route.label}</div>
                        <div className="font-mono text-[11px] text-muted">{route.path}</div>
                      </div>
                      <Select
                        value={assigned}
                        onChange={(e) => {
                          const val = e.target.value as StorefrontThemeId | "";
                          setConfig((prev) => {
                            const next = { ...prev.pageOverrides };
                            if (!val) delete next[route.path];
                            else next[route.path] = val;
                            return { ...prev, pageOverrides: next };
                          });
                        }}
                        className="w-full sm:w-64"
                        options={[
                          {
                            value: "",
                            label: `Inherit Global (${activePresetDef.name})`,
                          },
                          ...STOREFRONT_THEME_LIST.map((t) => ({
                            value: t.id,
                            label: `${t.name} (${t.inspiration})`,
                          })),
                        ]}
                      />
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </>
      )}
    </CrudPageShell>
  );
}
