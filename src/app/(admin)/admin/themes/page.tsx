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

export default function AdminThemeStudioPage() {
  const { toast } = useToast();
  const { applyThemeLive, refreshConfig } = useSite();

  const [config, setConfig] = useState<StorefrontThemeConfig>(DEFAULT_THEME_CONFIG);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [activeTab, setActiveTab] = useState("presets");
  const [colorEditMode, setColorEditMode] = useState<"light" | "dark">("light");

  const loadTheme = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/settings", { cache: "no-store" });
      if (res.ok) {
        const d = await res.json();
        if (d.settings?.theme) {
          setConfig({ ...DEFAULT_THEME_CONFIG, ...d.settings.theme });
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
      if (colorEditMode === "dark") {
        return { ...prev, darkOverrides: { ...prev.darkOverrides, [key]: value } };
      }
      return { ...prev, lightOverrides: { ...prev.lightOverrides, [key]: value } };
    });
  };

  const resetCurrentModeColors = () => {
    setConfig((prev) =>
      colorEditMode === "dark"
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
        description: `Active preset: ${THEME_PRESETS[config.activePreset].name}`,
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

  const effectivePalette = resolvePaletteForMode(config, config.activePreset, colorEditMode);

  return (
    <CrudPageShell
      title="Storefront Theme Studio"
      description="Transform the entire storefront layout, typography, Light/Dark color tokens, and per-page themes. Admin panel remains untouched."
      breadcrumbs={[{ label: "Admin", href: "/admin" }, { label: "Theme Studio" }]}
      actions={
        <>
          <Link href="/" target="_blank">
            <Button variant="outline" size="sm">
              Preview Storefront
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
          { id: "presets", label: "5 Premium Themes", icon: <Layout className="h-3.5 w-3.5" /> },
          { id: "colors", label: "Full Color Token Editor (Light & Dark)", icon: <Sliders className="h-3.5 w-3.5" /> },
          { id: "pages", label: "Per-Page Theme Mapper", icon: <Globe className="h-3.5 w-3.5" /> },
        ]}
      />

      {loading ? (
        <div className="h-64 rounded-lg border border-border bg-surface animate-pulse" />
      ) : (
        <>
          {/* TAB 1: 5 CURATED THEMES + LAYOUT ARCHITECTURE */}
          {activeTab === "presets" && (
            <div className="space-y-6">
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
                {STOREFRONT_THEME_LIST.map((preset) => {
                  const selected = config.activePreset === preset.id;
                  return (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() => selectPreset(preset.id)}
                      className={`group flex flex-col overflow-hidden rounded-lg border text-left transition-all ${
                        selected
                          ? "border-accent ring-2 ring-accent/20 bg-surface"
                          : "border-border bg-surface hover:border-border-strong"
                      }`}
                    >
                      {/* Mini Visual Dual-Mode Preview */}
                      <div className="grid grid-cols-2 border-b border-border">
                        {[
                          { label: "Light", p: preset.light },
                          { label: "Dark", p: preset.dark },
                        ].map(({ label, p }) => (
                          <div
                            key={label}
                            style={{ backgroundColor: p.bgCanvas, color: p.textPrimary }}
                            className="p-3.5 space-y-2"
                          >
                            <div className="flex items-center justify-between text-[9px] font-mono uppercase opacity-70">
                              <span>{label}</span>
                              <span
                                className="h-2 w-2 rounded-full"
                                style={{ backgroundColor: p.accentSecondary }}
                              />
                            </div>
                            <div
                              style={{
                                backgroundColor: p.bgSurface,
                                borderColor: p.borderDefault,
                              }}
                              className="rounded border p-2 space-y-1.5"
                            >
                              <div
                                style={{ backgroundColor: p.bgSubtle }}
                                className="h-7 w-full rounded-sm"
                              />
                              <div
                                style={{ backgroundColor: p.textPrimary }}
                                className="h-1.5 w-3/4 rounded-full opacity-80"
                              />
                              <div className="flex items-center justify-between pt-0.5">
                                <div
                                  style={{ backgroundColor: p.textMuted }}
                                  className="h-1.5 w-1/3 rounded-full opacity-60"
                                />
                                <div
                                  style={{ backgroundColor: p.accentPrimary }}
                                  className="h-3 w-7 rounded-sm"
                                />
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>

                      {/* Metadata */}
                      <div className="p-4 flex-1 flex flex-col space-y-2">
                        <div className="flex items-center justify-between">
                          <span className="text-sm font-semibold text-primary">{preset.name}</span>
                          {selected && (
                            <span className="inline-flex items-center gap-1 rounded-full bg-accent px-2 py-0.5 text-[10px] font-semibold text-accent-foreground">
                              <Check className="h-3 w-3" /> Active
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-secondary leading-relaxed">{preset.tagline}</p>
                        <div className="pt-2 mt-auto flex flex-wrap gap-1.5">
                          <Badge variant="neutral">{preset.inspiration}</Badge>
                          <Badge variant="info">{preset.defaultHeroStyle}</Badge>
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
                    Mix and match Hero architecture, Header style, Product Card geometry, and Radius independently.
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
                      { value: "minimal-glass", label: "Minimal Frosted Glass" },
                      { value: "classic-two-row", label: "Classic Two-Row + Search" },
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
                    Complete UI Color Token Control ({THEME_PRESETS[config.activePreset].name})
                  </h2>
                  <p className="text-xs text-muted">
                    Customize every surface, text, border, button, accent, and status color separately for Light and Dark mode.
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <div className="inline-flex rounded-md border border-border bg-canvas p-0.5">
                    <button
                      type="button"
                      onClick={() => setColorEditMode("light")}
                      className={`inline-flex items-center gap-1.5 rounded-sm px-3 py-1.5 text-xs font-medium ${
                        colorEditMode === "light"
                          ? "bg-accent text-accent-foreground"
                          : "text-secondary hover:text-primary"
                      }`}
                    >
                      <Sun className="h-3.5 w-3.5" /> Light Mode
                    </button>
                    <button
                      type="button"
                      onClick={() => setColorEditMode("dark")}
                      className={`inline-flex items-center gap-1.5 rounded-sm px-3 py-1.5 text-xs font-medium ${
                        colorEditMode === "dark"
                          ? "bg-accent text-accent-foreground"
                          : "text-secondary hover:text-primary"
                      }`}
                    >
                      <Moon className="h-3.5 w-3.5" /> Dark Mode
                    </button>
                  </div>
                  <Button variant="outline" size="sm" onClick={resetCurrentModeColors}>
                    Reset {colorEditMode} colors
                  </Button>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                {COLOR_TOKEN_FIELDS.map((field) => {
                  const val = effectivePalette[field.key];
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
                        value={val.startsWith("#") ? val : "#111827"}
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
                  Assign a distinct visual theme to individual storefront routes (e.g. Swiss Industrial on Flash Sale, Editorial Atelier on Blog).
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
                            label: `Inherit Global (${THEME_PRESETS[config.activePreset].name})`,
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
