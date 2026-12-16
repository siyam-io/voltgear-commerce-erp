export type StorefrontThemeId =
  | "stormy-morning"
  | "blue-eclipse"
  | "lush-forest"
  | "chocolate-truffle"
  | "chili-spice";

export type HeroLayoutStyle =
  | "apple-editorial"
  | "split-telemetry"
  | "luxury-asymmetric"
  | "swiss-grid"
  | "retail-showcase";

export type HeaderLayoutStyle = "minimal-glass" | "classic-two-row" | "centered-editorial";
export type ProductCardLayoutStyle = "studio-clean" | "spec-bordered" | "editorial-airy" | "retail-bold";
export type UiDensity = "compact" | "comfortable" | "spacious";

export interface ThemeColorPalette {
  bgCanvas: string;
  bgSurface: string;
  bgSubtle: string;
  bgElevated: string;
  textPrimary: string;
  textSecondary: string;
  textMuted: string;
  borderDefault: string;
  borderStrong: string;
  accentPrimary: string;
  accentPrimaryHover: string;
  accentSecondary: string;
  accentForeground: string;
  statusSuccess: string;
  statusWarning: string;
  statusDanger: string;
}

export interface ThemePresetDefinition {
  id: StorefrontThemeId;
  name: string;
  tagline: string;
  inspiration: string;
  swatches: [string, string, string, string];
  defaultHeroStyle: HeroLayoutStyle;
  defaultHeaderStyle: HeaderLayoutStyle;
  defaultCardStyle: ProductCardLayoutStyle;
  defaultDensity: UiDensity;
  defaultRadius: "sharp" | "balanced" | "rounded";
  fontDisplay: string;
  fontBody: string;
  light: ThemeColorPalette;
  dark: ThemeColorPalette;
}

export interface StorefrontThemeConfig {
  activePreset: StorefrontThemeId;
  heroStyle: HeroLayoutStyle;
  headerStyle: HeaderLayoutStyle;
  cardStyle: ProductCardLayoutStyle;
  density: UiDensity;
  radiusPreset: "sharp" | "balanced" | "rounded";
  pageOverrides: Record<string, StorefrontThemeId>;
  lightOverrides: Partial<ThemeColorPalette>;
  darkOverrides: Partial<ThemeColorPalette>;
}

/**
 * 5 Designer-Curated Monochrome & Analogous Palettes
 * Calibrated for WCAG AA/AAA readability in both Light and Dark modes.
 */
export const THEME_PRESETS: Record<StorefrontThemeId, ThemePresetDefinition> = {
  "stormy-morning": {
    id: "stormy-morning",
    name: "Stormy Morning",
    tagline: "Calm steel blue-gray & misty sky tones for trustworthy, Nordic hardware elegance.",
    inspiration: "Nordic Studio & Apple",
    swatches: ["#6A89A7", "#BDDDFC", "#88BDF2", "#384959"],
    defaultHeroStyle: "apple-editorial",
    defaultHeaderStyle: "minimal-glass",
    defaultCardStyle: "studio-clean",
    defaultDensity: "spacious",
    defaultRadius: "rounded",
    fontDisplay: 'var(--font-plus-jakarta), var(--font-inter), sans-serif',
    fontBody: 'var(--font-inter), -apple-system, sans-serif',
    light: {
      bgCanvas: "#F7FAFC",
      bgSurface: "#FFFFFF",
      bgSubtle: "#EDF4FA",
      bgElevated: "#FFFFFF",
      textPrimary: "#1E2B37",
      textSecondary: "#334454",
      textMuted: "#48647F",
      borderDefault: "#DCE7F2",
      borderStrong: "#8FAAC4",
      accentPrimary: "#2B3B4A",
      accentPrimaryHover: "#1D2A36",
      accentSecondary: "#2B629B",
      accentForeground: "#FFFFFF",
      statusSuccess: "#1F7A53",
      statusWarning: "#B4690E",
      statusDanger: "#C23B3B",
    },
    dark: {
      bgCanvas: "#0F161E",
      bgSurface: "#17212C",
      bgSubtle: "#1F2D3B",
      bgElevated: "#263647",
      textPrimary: "#EDF5FC",
      textSecondary: "#BDDDFC",
      textMuted: "#7FA0BE",
      borderDefault: "#243444",
      borderStrong: "#354B61",
      accentPrimary: "#88BDF2",
      accentPrimaryHover: "#BDDDFC",
      accentSecondary: "#6A89A7",
      accentForeground: "#0F161E",
      statusSuccess: "#4ADE80",
      statusWarning: "#FBBF24",
      statusDanger: "#F87171",
    },
  },

  "blue-eclipse": {
    id: "blue-eclipse",
    name: "Blue Eclipse",
    tagline: "Midnight indigo depth & muted periwinkle accents built for sleek executive storefronts.",
    inspiration: "Midnight Luxury Tech",
    swatches: ["#272757", "#8686AC", "#505081", "#0F0E47"],
    defaultHeroStyle: "split-telemetry",
    defaultHeaderStyle: "classic-two-row",
    defaultCardStyle: "spec-bordered",
    defaultDensity: "comfortable",
    defaultRadius: "balanced",
    fontDisplay: 'var(--font-space-grotesk), var(--font-inter), sans-serif',
    fontBody: 'var(--font-inter), -apple-system, sans-serif',
    light: {
      bgCanvas: "#F6F6FB",
      bgSurface: "#FFFFFF",
      bgSubtle: "#ECECF6",
      bgElevated: "#FFFFFF",
      textPrimary: "#0F0E47",
      textSecondary: "#272757",
      textMuted: "#4E4E78",
      borderDefault: "#DDDDE9",
      borderStrong: "#BEBED6",
      accentPrimary: "#272757",
      accentPrimaryHover: "#0F0E47",
      accentSecondary: "#505081",
      accentForeground: "#FFFFFF",
      statusSuccess: "#1E7A56",
      statusWarning: "#B36A15",
      statusDanger: "#C43C4B",
    },
    dark: {
      bgCanvas: "#0B0B1E",
      bgSurface: "#141432",
      bgSubtle: "#1D1D44",
      bgElevated: "#272757",
      textPrimary: "#F0F0FA",
      textSecondary: "#B8B8D8",
      textMuted: "#8686AC",
      borderDefault: "#25254F",
      borderStrong: "#3A3A6E",
      accentPrimary: "#8686AC",
      accentPrimaryHover: "#A8A8CC",
      accentSecondary: "#6C6CA8",
      accentForeground: "#0B0B1E",
      statusSuccess: "#4ADE80",
      statusWarning: "#FBBF24",
      statusDanger: "#F87171",
    },
  },

  "lush-forest": {
    id: "lush-forest",
    name: "Lush Forest",
    tagline: "Botanical deep emerald, soft mint highlights, and calm organic luxury.",
    inspiration: "Bellroy & Aesop Store",
    swatches: ["#2E6F40", "#CFFFDC", "#68BA7F", "#253D2C"],
    defaultHeroStyle: "luxury-asymmetric",
    defaultHeaderStyle: "centered-editorial",
    defaultCardStyle: "editorial-airy",
    defaultDensity: "spacious",
    defaultRadius: "balanced",
    fontDisplay: 'var(--font-dm-sans), var(--font-inter), sans-serif',
    fontBody: 'var(--font-dm-sans), var(--font-inter), sans-serif',
    light: {
      bgCanvas: "#F5FAF6",
      bgSurface: "#FFFFFF",
      bgSubtle: "#E8F5EC",
      bgElevated: "#FFFFFF",
      textPrimary: "#1B2E21",
      textSecondary: "#253D2C",
      textMuted: "#3E624A",
      borderDefault: "#D6E8DC",
      borderStrong: "#B2D3BD",
      accentPrimary: "#253D2C",
      accentPrimaryHover: "#1A2C1F",
      accentSecondary: "#2E6F40",
      accentForeground: "#F5FAF6",
      statusSuccess: "#2E6F40",
      statusWarning: "#A66312",
      statusDanger: "#BA3232",
    },
    dark: {
      bgCanvas: "#0E1711",
      bgSurface: "#15231A",
      bgSubtle: "#1D3024",
      bgElevated: "#253D2C",
      textPrimary: "#ECF7EF",
      textSecondary: "#B7DFC3",
      textMuted: "#749F81",
      borderDefault: "#223829",
      borderStrong: "#32523D",
      accentPrimary: "#68BA7F",
      accentPrimaryHover: "#8FD1A2",
      accentSecondary: "#CFFFDC",
      accentForeground: "#0E1711",
      statusSuccess: "#68BA7F",
      statusWarning: "#FBBF24",
      statusDanger: "#F87171",
    },
  },

  "chocolate-truffle": {
    id: "chocolate-truffle",
    name: "Chocolate Truffle",
    tagline: "Warm espresso, roasted caramel, and soft cream surfaces for boutique craftsmanship.",
    inspiration: "Artisan Hardware Atelier",
    swatches: ["#753800", "#C05800", "#F5F6BA", "#3B240B"],
    defaultHeroStyle: "retail-showcase",
    defaultHeaderStyle: "classic-two-row",
    defaultCardStyle: "editorial-airy",
    defaultDensity: "spacious",
    defaultRadius: "balanced",
    fontDisplay: 'var(--font-dm-sans), var(--font-inter), sans-serif',
    fontBody: 'var(--font-inter), -apple-system, sans-serif',
    light: {
      bgCanvas: "#FAF8F3",
      bgSurface: "#FFFDF9",
      bgSubtle: "#F2ECE0",
      bgElevated: "#FFFDF9",
      textPrimary: "#2C1A08",
      textSecondary: "#4E341B",
      textMuted: "#634B34",
      borderDefault: "#E8DEC9",
      borderStrong: "#D4C2A3",
      accentPrimary: "#3B240B",
      accentPrimaryHover: "#573410",
      accentSecondary: "#C05800",
      accentForeground: "#FAF8F3",
      statusSuccess: "#2D7048",
      statusWarning: "#C05800",
      statusDanger: "#B42E2E",
    },
    dark: {
      bgCanvas: "#16100A",
      bgSurface: "#21170E",
      bgSubtle: "#2D2014",
      bgElevated: "#3B240B",
      textPrimary: "#F8F3E8",
      textSecondary: "#D9C7B0",
      textMuted: "#9E8468",
      borderDefault: "#332315",
      borderStrong: "#4C3520",
      accentPrimary: "#E08E45",
      accentPrimaryHover: "#F0A866",
      accentSecondary: "#C05800",
      accentForeground: "#16100A",
      statusSuccess: "#4ADE80",
      statusWarning: "#F5B942",
      statusDanger: "#F87171",
    },
  },

  "chili-spice": {
    id: "chili-spice",
    name: "Chili Editorial",
    tagline: "High-craft crimson & coral accents on stark architectural grids for flagship drops.",
    inspiration: "Teenage Engineering & Nothing",
    swatches: ["#CD1C18", "#FFA896", "#9B1313", "#38000A"],
    defaultHeroStyle: "swiss-grid",
    defaultHeaderStyle: "minimal-glass",
    defaultCardStyle: "retail-bold",
    defaultDensity: "compact",
    defaultRadius: "sharp",
    fontDisplay: 'var(--font-space-grotesk), var(--font-inter), sans-serif',
    fontBody: 'var(--font-inter), -apple-system, sans-serif',
    light: {
      bgCanvas: "#FBF8F8",
      bgSurface: "#FFFFFF",
      bgSubtle: "#F5ECEC",
      bgElevated: "#FFFFFF",
      textPrimary: "#24060B",
      textSecondary: "#4F2329",
      textMuted: "#6B4348",
      borderDefault: "#EBDADA",
      borderStrong: "#D6B8B8",
      accentPrimary: "#9B1313",
      accentPrimaryHover: "#7A0D0D",
      accentSecondary: "#CD1C18",
      accentForeground: "#FFFFFF",
      statusSuccess: "#1F7A4D",
      statusWarning: "#B85D0B",
      statusDanger: "#CD1C18",
    },
    dark: {
      bgCanvas: "#140709",
      bgSurface: "#1E0B0E",
      bgSubtle: "#2A1116",
      bgElevated: "#38000A",
      textPrimary: "#FBF2F2",
      textSecondary: "#E0BEBE",
      textMuted: "#A67C80",
      borderDefault: "#33161B",
      borderStrong: "#4D2229",
      accentPrimary: "#E5484D",
      accentPrimaryHover: "#FF6B6B",
      accentSecondary: "#FFA896",
      accentForeground: "#FFFFFF",
      statusSuccess: "#4ADE80",
      statusWarning: "#FBBF24",
      statusDanger: "#FF6B6B",
    },
  },
};

export const STOREFRONT_THEME_LIST = Object.values(THEME_PRESETS);

export const STOREFRONT_PAGE_ROUTES = [
  { path: "/", label: "Home Page" },
  { path: "/products", label: "Products Catalog" },
  { path: "/categories", label: "Categories" },
  { path: "/flash-sale", label: "Flash Sale" },
  { path: "/blog", label: "Blog & Guides" },
  { path: "/checkout", label: "Checkout" },
  { path: "/track-order", label: "Track Order" },
] as const;

export const DEFAULT_THEME_CONFIG: StorefrontThemeConfig = {
  activePreset: "stormy-morning",
  heroStyle: "apple-editorial",
  headerStyle: "minimal-glass",
  cardStyle: "studio-clean",
  density: "spacious",
  radiusPreset: "rounded",
  pageOverrides: {},
  lightOverrides: {},
  darkOverrides: {},
};

export function safeThemeId(id: string | undefined): StorefrontThemeId {
  if (id && id in THEME_PRESETS) return id as StorefrontThemeId;
  return "stormy-morning";
}

export function resolvePaletteForMode(
  config: StorefrontThemeConfig,
  presetId: StorefrontThemeId,
  mode: "light" | "dark"
): ThemeColorPalette {
  const preset = THEME_PRESETS[safeThemeId(presetId)];
  const base = mode === "dark" ? preset.dark : preset.light;
  const overrides = mode === "dark" ? config.darkOverrides : config.lightOverrides;
  const merged = { ...base };
  if (overrides) {
    for (const [k, v] of Object.entries(overrides)) {
      if (typeof v === "string" && v.trim()) {
        (merged as Record<string, string>)[k] = v.trim();
      }
    }
  }
  return merged;
}

export function resolveThemeIdForPath(
  config: StorefrontThemeConfig,
  pathname: string
): StorefrontThemeId {
  if (!config.pageOverrides) return safeThemeId(config.activePreset);
  const exact = config.pageOverrides[pathname];
  if (exact && exact in THEME_PRESETS) return exact;
  for (const [route, themeId] of Object.entries(config.pageOverrides)) {
    if (route !== "/" && pathname.startsWith(route) && themeId in THEME_PRESETS) {
      return themeId;
    }
  }
  return safeThemeId(config.activePreset);
}

export function paletteToCssVars(
  palette: ThemeColorPalette,
  preset: ThemePresetDefinition
): Record<string, string> {
  return {
    "--bg-canvas": palette.bgCanvas,
    "--bg-surface": palette.bgSurface,
    "--bg-subtle": palette.bgSubtle,
    "--bg-elevated": palette.bgElevated,
    "--text-primary": palette.textPrimary,
    "--text-secondary": palette.textSecondary,
    "--text-muted": palette.textMuted,
    "--border-default": palette.borderDefault,
    "--border-strong": palette.borderStrong,
    "--accent-primary": palette.accentPrimary,
    "--accent-primary-hover": palette.accentPrimaryHover,
    "--accent-secondary": palette.accentSecondary,
    "--accent-foreground": palette.accentForeground,
    "--status-success": palette.statusSuccess,
    "--status-warning": palette.statusWarning,
    "--status-danger": palette.statusDanger,
    "--font-display": preset.fontDisplay,
    "--font-sans": preset.fontBody,
  };
}
