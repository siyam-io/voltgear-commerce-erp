"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Search,
  ShoppingBag,
  Sun,
  Moon,
  User,
  Menu,
  X,
  Plus,
  Minus,
  Trash2,
  ArrowRight,
  Truck,
  ShieldCheck,
  LogOut,
  Package,
  ChevronDown,
} from "lucide-react";
import { useSite } from "@/components/shared/SiteProvider";
import { BrandLogo } from "@/components/shared/BrandLogo";
import { CurrencyDisplay } from "@/components/shared/CurrencyDisplay";
import { Drawer, Button } from "@/components/ui";
import {
  THEME_PRESETS,
  paletteToCssVars,
  resolvePaletteForMode,
  resolveThemeIdForPath,
} from "@/lib/themes";

interface SearchHit {
  id: string;
  title: string;
  slug: string;
  basePrice: number;
  image: string | null;
  categoryName: string;
}

export interface ShellAuthUser {
  id: string;
  name: string;
  email: string;
  avatar: string | null;
  isAdmin: boolean;
}

export function StorefrontShell({
  categories,
  activeFlashTitle,
  initialUser = null,
  children,
}: {
  categories: Array<{ id: string; name: string; slug: string }>;
  activeFlashTitle?: string | null;
  initialUser?: ShellAuthUser | null;
  children: React.ReactNode;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const {
    config,
    theme,
    toggleTheme,
    storefrontTheme,
    cart,
    cartCount,
    cartSubtotal,
    cartOpen,
    setCartOpen,
    updateCartQty,
    removeFromCart,
  } = useSite();

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [searchResults, setSearchResults] = useState<SearchHit[]>([]);
  const [searchFocused, setSearchFocused] = useState(false);
  const [authUser, setAuthUser] = useState<ShellAuthUser | null>(initialUser);
  const [userMenuOpen, setUserMenuOpen] = useState(false);

  // Resolve active Storefront theme (supports global + per-page theme overrides!)
  const activeThemeId = useMemo(
    () => resolveThemeIdForPath(storefrontTheme, pathname || "/"),
    [storefrontTheme, pathname]
  );
  const activePreset = THEME_PRESETS[activeThemeId] ?? THEME_PRESETS["studio-minimal"];
  const activePalette = useMemo(
    () => resolvePaletteForMode(storefrontTheme, activeThemeId, theme),
    [storefrontTheme, activeThemeId, theme]
  );
  const themeStyleVars = useMemo(
    () => paletteToCssVars(activePalette, activePreset) as React.CSSProperties,
    [activePalette, activePreset]
  );
  const effectiveRadius = storefrontTheme.radiusPreset || activePreset.defaultRadius;
  const headerStyle = storefrontTheme.headerStyle || activePreset.defaultHeaderStyle;

  const syncAuthUser = useCallback(async () => {
    try {
      const res = await fetch("/api/auth/me", { cache: "no-store" });
      if (res.ok) {
        const d = await res.json();
        setAuthUser(d.user || null);
      }
    } catch {
      // ignore
    }
  }, []);

  useEffect(() => {
    setAuthUser(initialUser);
  }, [initialUser]);

  useEffect(() => {
    const onAuthChange = () => {
      void syncAuthUser();
    };
    window.addEventListener("voltgear-auth-changed", onAuthChange);
    return () => window.removeEventListener("voltgear-auth-changed", onAuthChange);
  }, [syncAuthUser]);

  const handleSignOut = async () => {
    await fetch("/api/auth/logout", { method: "POST" });
    setAuthUser(null);
    setUserMenuOpen(false);
    window.dispatchEvent(new Event("voltgear-auth-changed"));
    router.push("/");
    router.refresh();
  };

  useEffect(() => {
    const q = searchQuery.trim();
    if (q.length < 2) {
      setSearchResults([]);
      return;
    }
    const timer = setTimeout(async () => {
      try {
        const res = await fetch(`/api/storefront/products?q=${encodeURIComponent(q)}&limit=6`);
        if (res.ok) {
          const d = await res.json();
          setSearchResults(d.products || []);
        }
      } catch {
        // ignore
      }
    }, 220);
    return () => clearTimeout(timer);
  }, [searchQuery]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!searchQuery.trim()) return;
    setSearchFocused(false);
    setSearchOpen(false);
    router.push(`/products?q=${encodeURIComponent(searchQuery.trim())}`);
  };

  const renderUserControl = () =>
    authUser ? (
      <div className="relative">
        <button
          type="button"
          onClick={() => setUserMenuOpen((v) => !v)}
          className="inline-flex h-9 items-center gap-2 rounded-full border border-border bg-surface px-2.5 text-xs font-medium text-primary hover:bg-subtle transition-colors"
        >
          {authUser.avatar ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={authUser.avatar}
              alt={authUser.name}
              className="h-5 w-5 rounded-full object-cover"
            />
          ) : (
            <User className="h-4 w-4 text-secondary" />
          )}
          <span className="hidden max-w-[96px] truncate sm:inline">{authUser.name}</span>
          <ChevronDown className="h-3.5 w-3.5 text-muted" />
        </button>
        {userMenuOpen && (
          <div className="absolute right-0 top-11 z-50 w-52 overflow-hidden rounded-lg border border-border-strong bg-surface py-1 shadow-md text-xs">
            <div className="border-b border-border px-3.5 py-2.5">
              <div className="font-semibold text-primary truncate">{authUser.name}</div>
              <div className="text-[11px] text-muted truncate">{authUser.email}</div>
            </div>
            <Link
              href="/account"
              onClick={() => setUserMenuOpen(false)}
              className="flex items-center gap-2 px-3.5 py-2 text-secondary hover:bg-subtle hover:text-primary"
            >
              <Package className="h-3.5 w-3.5" />
              Orders &amp; Profile
            </Link>
            {authUser.isAdmin && (
              <Link
                href="/admin"
                onClick={() => setUserMenuOpen(false)}
                className="flex items-center gap-2 px-3.5 py-2 text-secondary hover:bg-subtle hover:text-primary"
              >
                <ShieldCheck className="h-3.5 w-3.5" />
                Admin Console
              </Link>
            )}
            <button
              type="button"
              onClick={handleSignOut}
              className="flex w-full items-center gap-2 border-t border-border px-3.5 py-2 text-status-danger hover:bg-status-danger-bg"
            >
              <LogOut className="h-3.5 w-3.5" />
              Sign Out
            </button>
          </div>
        )}
      </div>
    ) : (
      <Link
        href="/login"
        className="inline-flex h-9 items-center gap-1.5 rounded-full border border-border bg-surface px-3.5 text-xs font-medium text-secondary hover:bg-subtle hover:text-primary transition-colors"
      >
        <User className="h-3.5 w-3.5" />
        <span className="hidden sm:inline">Sign In</span>
      </Link>
    );

  return (
    <div
      style={themeStyleVars}
      data-radius={effectiveRadius}
      data-sf-theme={activeThemeId}
      className="flex min-h-screen flex-col bg-canvas text-primary transition-colors duration-200"
    >
      {/* Subtle Top Utility Strip (only in classic-two-row mode) */}
      {headerStyle === "classic-two-row" && (
        <div className="border-b border-border bg-accent text-accent-foreground">
          <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-1.5 text-[11px] font-medium">
            <div className="flex items-center gap-2 truncate">
              <Truck className="h-3.5 w-3.5 shrink-0" />
              <span className="truncate">
                {activeFlashTitle
                  ? `${activeFlashTitle} — Live Now`
                  : `Official Warranty Hardware • Free Inside Dhaka Delivery Over 5,000 ${config.branding.currency.code}`}
              </span>
            </div>
            <div className="hidden items-center gap-4 sm:flex shrink-0">
              <Link href="/flash-sale" className="hover:underline">
                Flash Deals
              </Link>
              <Link href="/track-order" className="hover:underline">
                Track Order
              </Link>
              <Link href="/admin" className="hover:underline opacity-85">
                Admin Console
              </Link>
            </div>
          </div>
        </div>
      )}

      {/* Sticky Header — Adapts cleanly to headerStyle */}
      <header className="sticky top-0 z-40 border-b border-border/80 bg-surface/85 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4">
          {/* Left: Mobile Menu + Brand (or Nav in centered-editorial) */}
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              className="rounded-md border border-border p-1.5 text-secondary lg:hidden"
              aria-label="Toggle navigation"
            >
              {mobileMenuOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
            </button>
            {headerStyle !== "centered-editorial" ? (
              <Link href="/" className="flex items-center">
                <BrandLogo size="md" />
              </Link>
            ) : (
              <nav className="hidden lg:flex items-center gap-6 text-xs font-medium text-secondary">
                <Link href="/products" className="hover:text-primary">Shop</Link>
                <Link href="/categories" className="hover:text-primary">Categories</Link>
                <Link href="/flash-sale" className="text-accent-secondary font-medium">Flash Drop</Link>
                <Link href="/blog" className="hover:text-primary">Journal</Link>
              </nav>
            )}
          </div>

          {/* Center: Clean Nav (minimal-glass), Centered Brand (centered-editorial), or Search Bar (classic-two-row) */}
          {headerStyle === "minimal-glass" && (
            <nav className="hidden lg:flex items-center gap-7 text-[13px] font-medium text-secondary">
              <Link href="/products" className="hover:text-primary transition-colors">Store</Link>
              <Link href="/categories" className="hover:text-primary transition-colors">Categories</Link>
              {categories.slice(0, 3).map((cat) => (
                <Link
                  key={cat.id}
                  href={`/categories/${cat.slug}`}
                  className="hover:text-primary transition-colors"
                >
                  {cat.name}
                </Link>
              ))}
              <Link href="/flash-sale" className="text-accent-secondary font-medium hover:opacity-80">
                Flash Sale
              </Link>
              <Link href="/blog" className="hover:text-primary transition-colors">Guides</Link>
              <Link href="/track-order" className="hover:text-primary transition-colors">Track</Link>
            </nav>
          )}

          {headerStyle === "centered-editorial" && (
            <Link href="/" className="flex items-center">
              <BrandLogo size="md" />
            </Link>
          )}

          {headerStyle === "classic-two-row" && (
            <div className="relative hidden flex-1 max-w-md md:block">
              <form onSubmit={handleSearchSubmit}>
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  onFocus={() => setSearchFocused(true)}
                  onBlur={() => setTimeout(() => setSearchFocused(false), 180)}
                  placeholder="Search GaN chargers, 100W cables, Anker, SKU..."
                  className="h-9 w-full rounded-md border border-border-strong bg-canvas pl-9 pr-3 text-xs text-primary placeholder:text-muted focus:border-accent focus:outline-none"
                />
              </form>
              {searchFocused && searchResults.length > 0 && (
                <div className="absolute left-0 right-0 top-11 z-50 overflow-hidden rounded-lg border border-border-strong bg-surface shadow-md divide-y divide-border">
                  {searchResults.map((hit) => (
                    <Link
                      key={hit.id}
                      href={`/products/${hit.slug}`}
                      className="flex items-center justify-between gap-3 px-3.5 py-2.5 hover:bg-subtle"
                    >
                      <div className="min-w-0">
                        <div className="truncate text-xs font-medium text-primary">{hit.title}</div>
                        <div className="text-[10px] text-muted">{hit.categoryName}</div>
                      </div>
                      <span className="text-xs font-semibold text-primary shrink-0">
                        <CurrencyDisplay amount={hit.basePrice} />
                      </span>
                    </Link>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Right Utility Controls */}
          <div className="flex items-center gap-2">
            {headerStyle !== "classic-two-row" && (
              <button
                type="button"
                onClick={() => setSearchOpen((v) => !v)}
                className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-border bg-surface text-secondary hover:bg-subtle hover:text-primary transition-colors"
                aria-label="Search catalog"
              >
                <Search className="h-4 w-4" />
              </button>
            )}
            <button
              type="button"
              onClick={toggleTheme}
              className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-border bg-surface text-secondary hover:bg-subtle hover:text-primary transition-colors"
              aria-label="Toggle color mode"
            >
              {theme === "dark" ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>
            {renderUserControl()}
            <button
              type="button"
              onClick={() => setCartOpen(true)}
              className="relative inline-flex h-9 items-center gap-2 rounded-full bg-accent px-3.5 text-xs font-medium text-accent-foreground hover:bg-accent-hover transition-colors"
            >
              <ShoppingBag className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Bag</span>
              <span className="font-mono tabular-nums">{cartCount}</span>
            </button>
          </div>
        </div>

        {/* Slide-down clean Search Bar for minimal-glass & centered-editorial */}
        {searchOpen && headerStyle !== "classic-two-row" && (
          <div className="border-t border-border bg-surface px-4 py-3">
            <div className="relative mx-auto max-w-2xl">
              <form onSubmit={handleSearchSubmit}>
                <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
                <input
                  autoFocus
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search chargers, power banks, earbuds, or SKU..."
                  className="h-10 w-full rounded-full border border-border-strong bg-canvas pl-10 pr-4 text-sm text-primary placeholder:text-muted focus:border-accent focus:outline-none"
                />
              </form>
              {searchResults.length > 0 && (
                <div className="mt-2 overflow-hidden rounded-lg border border-border bg-surface divide-y divide-border shadow-md">
                  {searchResults.map((hit) => (
                    <Link
                      key={hit.id}
                      href={`/products/${hit.slug}`}
                      onClick={() => setSearchOpen(false)}
                      className="flex items-center justify-between gap-3 px-4 py-2.5 hover:bg-subtle"
                    >
                      <div className="min-w-0">
                        <div className="truncate text-xs font-medium text-primary">{hit.title}</div>
                        <div className="text-[11px] text-muted">{hit.categoryName}</div>
                      </div>
                      <span className="text-xs font-semibold text-primary shrink-0">
                        <CurrencyDisplay amount={hit.basePrice} />
                      </span>
                    </Link>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {/* Second-Row Category Navigation (only for classic-two-row) */}
        {headerStyle === "classic-two-row" && (
          <nav className="hidden border-t border-border bg-surface lg:block">
            <div className="mx-auto flex max-w-7xl items-center gap-6 px-4 py-2 text-xs font-medium text-secondary">
              <Link href="/products" className="text-primary font-semibold hover:underline">
                All Products
              </Link>
              <Link href="/categories" className="hover:text-primary">
                Categories
              </Link>
              {categories.slice(0, 6).map((cat) => (
                <Link
                  key={cat.id}
                  href={`/categories/${cat.slug}`}
                  className="hover:text-primary transition-colors"
                >
                  {cat.name}
                </Link>
              ))}
              <Link href="/flash-sale" className="ml-auto font-semibold text-accent-secondary hover:underline">
                Flash Sale
              </Link>
              <Link href="/blog" className="hover:text-primary">
                Guides &amp; Blog
              </Link>
            </div>
          </nav>
        )}

        {/* Mobile Drawer Nav */}
        {mobileMenuOpen && (
          <div className="border-t border-border bg-surface px-4 py-3 space-y-2 lg:hidden">
            <form onSubmit={handleSearchSubmit}>
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search hardware..."
                className="h-9 w-full rounded-md border border-border-strong bg-canvas px-3 text-xs"
              />
            </form>
            <div className="grid grid-cols-2 gap-1.5 pt-1 text-xs">
              <Link href="/products" onClick={() => setMobileMenuOpen(false)} className="rounded-md px-2 py-1.5 hover:bg-subtle font-medium">
                All Products
              </Link>
              <Link href="/categories" onClick={() => setMobileMenuOpen(false)} className="rounded-md px-2 py-1.5 hover:bg-subtle">
                Categories
              </Link>
              <Link href="/flash-sale" onClick={() => setMobileMenuOpen(false)} className="rounded-md px-2 py-1.5 hover:bg-subtle text-accent-secondary font-medium">
                Flash Sale
              </Link>
              <Link href="/blog" onClick={() => setMobileMenuOpen(false)} className="rounded-md px-2 py-1.5 hover:bg-subtle">
                Blog
              </Link>
              <Link href="/track-order" onClick={() => setMobileMenuOpen(false)} className="rounded-md px-2 py-1.5 hover:bg-subtle">
                Track Order
              </Link>
              {authUser ? (
                <Link href="/account" onClick={() => setMobileMenuOpen(false)} className="rounded-md px-2 py-1.5 hover:bg-subtle font-medium">
                  My Account ({authUser.name.split(" ")[0]})
                </Link>
              ) : (
                <Link href="/login" onClick={() => setMobileMenuOpen(false)} className="rounded-md px-2 py-1.5 hover:bg-subtle">
                  Sign In
                </Link>
              )}
            </div>
          </div>
        )}
      </header>

      {/* Page Body */}
      <main className="flex-1">{children}</main>

      {/* Refined Editorial Footer */}
      <footer className="mt-20 border-t border-border bg-surface">
        <div className="mx-auto grid max-w-7xl grid-cols-1 gap-10 px-4 py-14 sm:grid-cols-2 lg:grid-cols-4">
          <div className="space-y-3">
            <BrandLogo size="sm" />
            <p className="text-xs leading-relaxed text-muted">{config.branding.tagline}</p>
            <p className="text-xs text-secondary">{config.contacts.address}</p>
          </div>

          <div className="space-y-2.5">
            <h3 className="text-[11px] font-semibold uppercase tracking-widest text-primary">Catalog</h3>
            <ul className="space-y-2 text-xs text-secondary">
              <li><Link href="/products" className="hover:text-primary">All Accessories</Link></li>
              <li><Link href="/categories" className="hover:text-primary">Categories Directory</Link></li>
              <li><Link href="/flash-sale" className="hover:text-primary">Flash Sale Drops</Link></li>
              <li><Link href="/blog" className="hover:text-primary">Engineering Guides</Link></li>
            </ul>
          </div>

          <div className="space-y-2.5">
            <h3 className="text-[11px] font-semibold uppercase tracking-widest text-primary">Support</h3>
            <ul className="space-y-2 text-xs text-secondary">
              <li><Link href="/track-order" className="hover:text-primary">Track Your Order</Link></li>
              <li><Link href="/account" className="hover:text-primary">My Account</Link></li>
              <li><Link href="/admin" className="hover:text-primary">Admin Console</Link></li>
              <li className="text-muted">{config.contacts.businessHours}</li>
            </ul>
          </div>

          <div className="space-y-2.5">
            <h3 className="text-[11px] font-semibold uppercase tracking-widest text-primary">Contact</h3>
            <div className="space-y-1 text-xs text-secondary">
              <div>{config.contacts.phone}</div>
              <div>{config.contacts.supportEmail}</div>
            </div>
            {config.socialLinks.length > 0 && (
              <div className="flex flex-wrap gap-2 pt-2">
                {config.socialLinks.map((s) => (
                  <a
                    key={s.id}
                    href={s.url}
                    target="_blank"
                    rel="noreferrer"
                    className="rounded-full border border-border px-3 py-1 text-[11px] text-secondary hover:border-border-strong hover:text-primary transition-colors"
                  >
                    {s.platform}
                  </a>
                ))}
              </div>
            )}
          </div>
        </div>
        <div className="border-t border-border py-5 text-center text-[11px] text-muted">
          © {new Date().getFullYear()} {config.branding.storeName}. Certified Mobile Hardware &amp; Official Warranty.
        </div>
      </footer>

      {/* Slide-Over Cart Drawer */}
      <Drawer
        open={cartOpen}
        onClose={() => setCartOpen(false)}
        title={`Shopping Bag (${cartCount})`}
        description="Live inventory reservation on checkout."
        footer={
          cart.length > 0 ? (
            <div className="space-y-3">
              <div className="flex items-center justify-between text-sm font-semibold text-primary">
                <span>Subtotal</span>
                <CurrencyDisplay amount={cartSubtotal} />
              </div>
              <p className="flex items-center gap-1.5 text-[11px] text-muted">
                <ShieldCheck className="h-3.5 w-3.5" />
                Shipping &amp; coupon codes calculated at checkout.
              </p>
              <Link href="/checkout" onClick={() => setCartOpen(false)} className="block">
                <Button className="w-full" size="lg">
                  Proceed to Checkout
                  <ArrowRight className="h-4 w-4" />
                </Button>
              </Link>
            </div>
          ) : undefined
        }
      >
        {cart.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-16 text-center">
            <ShoppingBag className="h-8 w-8 text-muted mb-2" />
            <p className="text-sm font-medium text-primary">Your bag is empty</p>
            <p className="text-xs text-muted mt-1">Explore GaN chargers, 100W cables, and power banks.</p>
          </div>
        ) : (
          <div className="divide-y divide-border">
            {cart.map((item) => (
              <div key={item.variantId} className="flex gap-3 py-3.5">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={item.image || `/api/placeholder?title=${encodeURIComponent(item.title)}`}
                  alt={item.title}
                  className="h-16 w-16 shrink-0 rounded-md border border-border object-cover bg-subtle"
                />
                <div className="min-w-0 flex-1">
                  <div className="flex items-start justify-between gap-2">
                    <Link
                      href={`/products/${item.slug}`}
                      onClick={() => setCartOpen(false)}
                      className="line-clamp-2 text-xs font-semibold text-primary hover:underline"
                    >
                      {item.title}
                    </Link>
                    <button
                      type="button"
                      onClick={() => removeFromCart(item.variantId)}
                      className="text-muted hover:text-status-danger"
                      aria-label="Remove item"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                  <p className="mt-0.5 font-mono text-[10px] text-muted">{item.variantName}</p>
                  <div className="mt-2 flex items-center justify-between">
                    <div className="inline-flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => updateCartQty(item.variantId, item.quantity - 1)}
                        className="inline-flex h-6 w-6 items-center justify-center rounded-sm border border-border bg-canvas"
                      >
                        <Minus className="h-3 w-3" />
                      </button>
                      <span className="w-6 text-center text-xs tabular-nums">{item.quantity}</span>
                      <button
                        type="button"
                        onClick={() => updateCartQty(item.variantId, item.quantity + 1)}
                        className="inline-flex h-6 w-6 items-center justify-center rounded-sm border border-border bg-canvas"
                      >
                        <Plus className="h-3 w-3" />
                      </button>
                    </div>
                    <span className="text-xs font-semibold text-primary">
                      <CurrencyDisplay amount={item.price * item.quantity} />
                    </span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </Drawer>
    </div>
  );
}
