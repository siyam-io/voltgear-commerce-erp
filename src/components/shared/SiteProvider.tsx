"use client";

import React, { createContext, useCallback, useContext, useEffect, useState } from "react";
import { CurrencyConfig, DEFAULT_CURRENCY, formatCurrency } from "@/lib/currency";
import type { BrandingSettings, ContactSettings, MarketingSettings } from "@/lib/settings";
import { DEFAULT_THEME_CONFIG, StorefrontThemeConfig } from "@/lib/themes";

export interface CartItem {
  productId: string;
  variantId: string;
  slug: string;
  title: string;
  variantName: string;
  sku: string;
  image: string;
  price: number;
  compareAtPrice?: number | null;
  quantity: number;
  maxStock: number;
}

export interface PublicSiteConfigClient {
  branding: BrandingSettings;
  theme?: StorefrontThemeConfig;
  contacts: ContactSettings;
  marketing: MarketingSettings;
  payments: {
    codEnabled: boolean;
    codInstructions: string;
    sslcommerzEnabled: boolean;
    sslcommerzSandbox: boolean;
    mfsEnabled: boolean;
    mfsInstructions: string;
  };
  auth: {
    allowRegistration: boolean;
    allowGuestCheckout: boolean;
    minPasswordLength: number;
  };
  socialLinks: Array<{ id: string; platform: string; url: string; sortOrder: number }>;
  shippingMethods: Array<{
    id: string;
    name: string;
    zone: string;
    baseFee: number;
    freeThreshold: number | null;
    estimatedDays: string;
  }>;
}

interface SiteContextValue {
  config: PublicSiteConfigClient;
  currency: CurrencyConfig;
  formatPrice: (amount: number | string | null | undefined) => string;
  theme: "light" | "dark";
  toggleTheme: () => void;
  refreshConfig: () => Promise<void>;
  applyBrandingLive: (branding: BrandingSettings) => void;
  storefrontTheme: StorefrontThemeConfig;
  applyThemeLive: (themeConfig: StorefrontThemeConfig) => void;
  cart: CartItem[];
  cartCount: number;
  cartSubtotal: number;
  cartOpen: boolean;
  setCartOpen: (open: boolean) => void;
  addToCart: (item: Omit<CartItem, "quantity">, qty?: number) => void;
  updateCartQty: (variantId: string, qty: number) => void;
  removeFromCart: (variantId: string) => void;
  clearCart: () => void;
}

const SiteContext = createContext<SiteContextValue | null>(null);

const CART_STORAGE_KEY = "voltgear_cart_v1";
const THEME_STORAGE_KEY = "voltgear_theme_v1";

function applyTokensToDocument(branding: BrandingSettings, theme: "light" | "dark") {
  if (typeof document === "undefined") return;
  const root = document.documentElement;
  if (theme === "dark") {
    root.classList.add("dark");
  } else {
    root.classList.remove("dark");
  }
  root.setAttribute("data-radius", branding.radiusPreset || "balanced");
  if (theme === "light" && branding.primaryColor) {
    root.style.setProperty("--accent-primary", branding.primaryColor);
  } else {
    root.style.removeProperty("--accent-primary");
  }
  if (branding.accentColor) {
    root.style.setProperty("--accent-secondary", branding.accentColor);
  }
}

export function SiteProvider({
  initialConfig,
  children,
}: {
  initialConfig: PublicSiteConfigClient;
  children: React.ReactNode;
}) {
  const [config, setConfig] = useState<PublicSiteConfigClient>(initialConfig);
  const [theme, setTheme] = useState<"light" | "dark">(initialConfig.branding.defaultTheme || "light");
  const [cart, setCart] = useState<CartItem[]>([]);
  const [cartOpen, setCartOpen] = useState(false);

  // Hydrate theme and cart from localStorage
  useEffect(() => {
    try {
      const savedTheme = localStorage.getItem(THEME_STORAGE_KEY);
      if (savedTheme === "dark" || savedTheme === "light") {
        setTheme(savedTheme);
        applyTokensToDocument(config.branding, savedTheme);
      } else {
        applyTokensToDocument(config.branding, initialConfig.branding.defaultTheme || "light");
      }

      const rawCart = localStorage.getItem(CART_STORAGE_KEY);
      if (rawCart) {
        const parsed = JSON.parse(rawCart);
        if (Array.isArray(parsed)) setCart(parsed);
      }
    } catch {
      // Ignore storage errors
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    applyTokensToDocument(config.branding, theme);
  }, [config.branding, theme]);

  const persistCart = (next: CartItem[]) => {
    setCart(next);
    try {
      localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(next));
    } catch {
      // Ignore storage errors
    }
  };

  const toggleTheme = useCallback(() => {
    setTheme((prev) => {
      const next = prev === "dark" ? "light" : "dark";
      try {
        localStorage.setItem(THEME_STORAGE_KEY, next);
      } catch {
        // ignore
      }
      return next;
    });
  }, []);

  const refreshConfig = useCallback(async () => {
    try {
      const res = await fetch("/api/settings/public", { cache: "no-store" });
      if (res.ok) {
        const data = (await res.json()) as PublicSiteConfigClient;
        setConfig(data);
      }
    } catch {
      // ignore
    }
  }, []);

  const applyBrandingLive = useCallback((branding: BrandingSettings) => {
    setConfig((prev) => ({ ...prev, branding }));
  }, []);

  const applyThemeLive = useCallback((themeConfig: StorefrontThemeConfig) => {
    setConfig((prev) => ({ ...prev, theme: themeConfig }));
  }, []);

  const storefrontTheme = config.theme ?? DEFAULT_THEME_CONFIG;

  const addToCart = useCallback((item: Omit<CartItem, "quantity">, qty = 1) => {
    setCart((prev) => {
      const existing = prev.find((i) => i.variantId === item.variantId);
      let next: CartItem[];
      if (existing) {
        next = prev.map((i) =>
          i.variantId === item.variantId
            ? { ...i, quantity: Math.min(i.maxStock, i.quantity + qty) }
            : i
        );
      } else {
        next = [...prev, { ...item, quantity: Math.min(item.maxStock, Math.max(1, qty)) }];
      }
      try {
        localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(next));
      } catch {
        // ignore
      }
      return next;
    });
  }, []);

  const updateCartQty = useCallback((variantId: string, qty: number) => {
    setCart((prev) => {
      const next =
        qty <= 0
          ? prev.filter((i) => i.variantId !== variantId)
          : prev.map((i) =>
              i.variantId === variantId ? { ...i, quantity: Math.min(i.maxStock, qty) } : i
            );
      try {
        localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(next));
      } catch {
        // ignore
      }
      return next;
    });
  }, []);

  const removeFromCart = useCallback((variantId: string) => {
    setCart((prev) => {
      const next = prev.filter((i) => i.variantId !== variantId);
      try {
        localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(next));
      } catch {
        // ignore
      }
      return next;
    });
  }, []);

  const clearCart = useCallback(() => persistCart([]), []);

  const currency = config.branding.currency || DEFAULT_CURRENCY;
  const formatPrice = useCallback(
    (amount: number | string | null | undefined) => formatCurrency(amount, currency),
    [currency]
  );

  const cartCount = cart.reduce((sum, i) => sum + i.quantity, 0);
  const cartSubtotal = cart.reduce((sum, i) => sum + i.price * i.quantity, 0);

  return (
    <SiteContext.Provider
      value={{
        config,
        currency,
        formatPrice,
        theme,
        toggleTheme,
        refreshConfig,
        applyBrandingLive,
        storefrontTheme,
        applyThemeLive,
        cart,
        cartCount,
        cartSubtotal,
        cartOpen,
        setCartOpen,
        addToCart,
        updateCartQty,
        removeFromCart,
        clearCart,
      }}
    >
      {children}
    </SiteContext.Provider>
  );
}

export function useSite() {
  const ctx = useContext(SiteContext);
  if (!ctx) {
    throw new Error("useSite must be used inside SiteProvider");
  }
  return ctx;
}
