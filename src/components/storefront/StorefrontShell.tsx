"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import Image from "next/image";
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
  ShieldCheck,
  LogOut,
  Package,
  ChevronDown,
} from "lucide-react";
import { useSite } from "@/components/shared/SiteProvider";
import { BrandIcon, BrandLogo } from "@/components/shared/BrandLogo";
import { CurrencyDisplay } from "@/components/shared/CurrencyDisplay";
import { Drawer, Button } from "@/components/ui";
import {
  THEME_PRESETS,
  paletteToCssVars,
  resolvePaletteForMode,
  resolveThemeIdForPath,
  safeThemeId,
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

const PRIMARY_NAV = [
  { href: "/products", label: "Shop" },
  { href: "/categories", label: "Categories" },
  { href: "/flash-sale", label: "Flash Drop", highlight: true },
  { href: "/blog", label: "Guides" },
  { href: "/track-order", label: "Track Order" },
];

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
  const [authUser, setAuthUser] = useState<ShellAuthUser | null>(initialUser);
  const [userMenuOpen, setUserMenuOpen] = useState(false);

  const activeThemeId = useMemo(
    () => resolveThemeIdForPath(storefrontTheme, pathname || "/"),
    [storefrontTheme, pathname]
  );
  const activePreset = THEME_PRESETS[safeThemeId(activeThemeId)];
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
        const res = await fetch(`/api/storefront/products?q=${encodeURIComponent(q)}&limit=5`);
        if (res.ok) {
          const d = await res.json();
          setSearchResults(d.products || []);
        }
      } catch {
        // ignore
      }
    }, 200);
    return () => clearTimeout(timer);
  }, [searchQuery]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!searchQuery.trim()) return;
    setSearchOpen(false);
    router.push(`/products?q=${encodeURIComponent(searchQuery.trim())}`);
  };

  const storeName = config.branding.storeName || "VoltGear";
  const isVoltGear = storeName.toLowerCase() === "voltgear";

  const renderBrandCompact = () => (
    <Link href="/" className="inline-flex items-center gap-2.5 group">
      <BrandIcon className="h-7 w-7 transition-transform duration-200 group-hover:scale-[1.03]" />
      <span
        className="text-[15px] font-bold tracking-tight text-primary"
        style={{ fontFamily: "var(--font-display, var(--font-sans))" }}
      >
        {isVoltGear ? (
          <>
            Volt<span style={{ color: "var(--accent-secondary)" }}>Gear</span>
          </>
        ) : (
          storeName
        )}
      </span>
    </Link>
  );

  const renderNavLinks = () => (
    <nav aria-label="Primary navigation" className="hidden lg:flex items-center gap-1">
      {PRIMARY_NAV.map((item) => {
        const active =
          item.href === "/" ? pathname === "/" : pathname?.startsWith(item.href);
        return (
          <Link
            key={item.href}
            href={item.href}
            aria-current={active ? "page" : undefined}
            className={`rounded-md px-3 py-1.5 text-[13px] font-medium transition-colors ${
              active
                ? "bg-subtle text-primary"
                : item.highlight
                  ? "text-accent-secondary hover:bg-subtle"
                  : "text-secondary hover:bg-subtle/70 hover:text-primary"
            }`}
          >
            {item.label}
          </Link>
        );
      })}
    </nav>
  );

  const renderUtilities = () => (
    <div className="flex items-center gap-1">
      <button
        type="button"
        onClick={() => setSearchOpen((v) => !v)}
        className="inline-flex h-9 w-9 items-center justify-center rounded-md text-secondary hover:bg-subtle hover:text-primary transition-colors"
        aria-label="Toggle product search"
        aria-expanded={searchOpen}
      >
        <Search className="h-[18px] w-[18px]" aria-hidden="true" />
      </button>

      <button
        type="button"
        onClick={toggleTheme}
        className="inline-flex h-9 w-9 items-center justify-center rounded-md text-secondary hover:bg-subtle hover:text-primary transition-colors"
        aria-label={theme === "dark" ? "Switch to light mode" : "Switch to dark mode"}
      >
        {theme === "dark" ? (
          <Sun className="h-[18px] w-[18px]" aria-hidden="true" />
        ) : (
          <Moon className="h-[18px] w-[18px]" aria-hidden="true" />
        )}
      </button>

      {authUser ? (
        <div className="relative">
          <button
            type="button"
            onClick={() => setUserMenuOpen((v) => !v)}
            aria-label="Account menu"
            aria-expanded={userMenuOpen}
            aria-haspopup="menu"
            className="inline-flex h-9 items-center gap-1.5 rounded-md px-2.5 text-[13px] font-medium text-primary hover:bg-subtle transition-colors"
          >
            {authUser.avatar ? (
              <Image
                src={authUser.avatar}
                alt={authUser.name}
                width={20}
                height={20}
                loading="lazy"
                className="h-5 w-5 rounded-full object-cover"
              />
            ) : (
              <span className="flex h-6 w-6 items-center justify-center rounded-full bg-subtle text-[11px] font-semibold text-primary">
                {authUser.name.slice(0, 1).toUpperCase()}
              </span>
            )}
            <span className="hidden max-w-[90px] truncate sm:inline">
              {authUser.name.split(" ")[0]}
            </span>
            <ChevronDown className="h-3.5 w-3.5 text-muted" aria-hidden="true" />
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
          className="inline-flex h-9 items-center gap-1.5 rounded-md px-3 text-[13px] font-medium text-secondary hover:bg-subtle hover:text-primary transition-colors"
        >
          <User className="h-4 w-4" />
          <span className="hidden sm:inline">Sign In</span>
        </Link>
      )}

      <button
        type="button"
        onClick={() => setCartOpen(true)}
        aria-label={`Open shopping bag (${cartCount} ${cartCount === 1 ? "item" : "items"})`}
        aria-expanded={cartOpen}
        className="ml-1 inline-flex h-9 items-center gap-2 rounded-md bg-accent px-3.5 text-[13px] font-medium text-accent-foreground hover:bg-accent-hover transition-colors"
      >
        <ShoppingBag className="h-4 w-4" aria-hidden="true" />
        <span
          role="status"
          aria-live="polite"
          className="font-mono text-xs tabular-nums"
        >
          {cartCount}
        </span>
      </button>
    </div>
  );

  return (
    <div
      style={themeStyleVars}
      data-radius={effectiveRadius}
      data-sf-theme={activeThemeId}
      className="flex min-h-screen flex-col bg-canvas text-primary transition-colors duration-200"
    >
      {/* Ultra-Clean Flagship Navbar */}
      <header className="sticky top-0 z-40 border-b border-border/80 bg-surface/90 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4">
          {headerStyle === "centered-editorial" ? (
            <>
              <div className="flex items-center gap-2 flex-1">
                <button
                  type="button"
                  onClick={() => setMobileMenuOpen((v) => !v)}
                  className="rounded-md p-2 text-secondary hover:bg-subtle lg:hidden"
                  aria-label="Toggle navigation menu"
                  aria-expanded={mobileMenuOpen}
                >
                  {mobileMenuOpen ? <X className="h-4 w-4" aria-hidden="true" /> : <Menu className="h-4 w-4" aria-hidden="true" />}
                </button>
                {renderNavLinks()}
              </div>
              <div className="shrink-0">{renderBrandCompact()}</div>
              <div className="flex flex-1 justify-end">{renderUtilities()}</div>
            </>
          ) : (
            <>
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => setMobileMenuOpen((v) => !v)}
                  className="rounded-md p-2 text-secondary hover:bg-subtle lg:hidden"
                  aria-label="Toggle navigation menu"
                  aria-expanded={mobileMenuOpen}
                >
                  {mobileMenuOpen ? <X className="h-4 w-4" aria-hidden="true" /> : <Menu className="h-4 w-4" aria-hidden="true" />}
                </button>
                {renderBrandCompact()}
              </div>

              {renderNavLinks()}
              {renderUtilities()}
            </>
          )}
        </div>

        {/* Optional Sub-Bar ONLY for classic-two-row */}
        {headerStyle === "classic-two-row" && categories.length > 0 && (
          <div className="hidden border-t border-border/70 bg-subtle/40 lg:block">
            <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-2 text-xs text-secondary">
              <div className="flex items-center gap-5">
                {categories.slice(0, 6).map((cat) => (
                  <Link
                    key={cat.id}
                    href={`/categories/${cat.slug}`}
                    className="hover:text-primary transition-colors"
                  >
                    {cat.name}
                  </Link>
                ))}
              </div>
              {activeFlashTitle && (
                <Link
                  href="/flash-sale"
                  className="font-mono text-[11px] font-medium text-accent-secondary hover:underline"
                >
                  {activeFlashTitle} →
                </Link>
              )}
            </div>
          </div>
        )}

        {/* Clean Slide-Down Search Panel */}
        {searchOpen && (
          <div className="border-t border-border bg-surface px-4 py-3.5 shadow-sm">
            <div className="mx-auto max-w-2xl">
              <form onSubmit={handleSearchSubmit} className="relative flex items-center gap-2">
                <Search className="pointer-events-none absolute left-3.5 h-4 w-4 text-muted" />
                <input
                  autoFocus
                  type="search"
                  aria-label="Search products"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search GaN chargers, 100W cables, earbuds, or SKU..."
                  className="h-10 w-full rounded-md border border-border-strong bg-canvas pl-10 pr-4 text-sm text-primary placeholder:text-muted focus:border-accent focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => setSearchOpen(false)}
                  className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-md text-muted hover:bg-subtle hover:text-primary"
                  aria-label="Close search"
                >
                  <X className="h-4 w-4" />
                </button>
              </form>

              {searchResults.length > 0 && (
                <div className="mt-2.5 overflow-hidden rounded-lg border border-border bg-surface divide-y divide-border">
                  {searchResults.map((hit) => (
                    <Link
                      key={hit.id}
                      href={`/products/${hit.slug}`}
                      onClick={() => setSearchOpen(false)}
                      className="flex items-center justify-between gap-3 px-3.5 py-2.5 hover:bg-subtle transition-colors"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="relative h-10 w-12 overflow-hidden rounded-sm bg-subtle shrink-0">
                          <Image
                            src={hit.image || `/api/placeholder?title=${encodeURIComponent(hit.title)}`}
                            alt={hit.title}
                            fill
                            loading="lazy"
                            unoptimized={!hit.image}
                            sizes="48px"
                            className="object-cover"
                          />
                        </div>
                        <div className="min-w-0">
                          <div className="truncate text-xs font-medium text-primary">{hit.title}</div>
                          <div className="text-[11px] text-muted">{hit.categoryName}</div>
                        </div>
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

        {/* Mobile Menu */}
        {mobileMenuOpen && (
          <nav
            aria-label="Mobile navigation"
            className="border-t border-border bg-surface px-4 py-4 space-y-2 lg:hidden"
          >
            {PRIMARY_NAV.map((item) => {
              const active =
                item.href === "/" ? pathname === "/" : pathname?.startsWith(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  aria-current={active ? "page" : undefined}
                  onClick={() => setMobileMenuOpen(false)}
                  className="block rounded-md px-3 py-2 text-sm font-medium text-secondary hover:bg-subtle hover:text-primary"
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>
        )}
      </header>

      {/* Main Page Content */}
      <main id="main-content" tabIndex={-1} className="flex-1 focus:outline-none">
        {children}
      </main>

      {/* Footer */}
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
              <li><Link href="/categories" className="hover:text-primary">Categories</Link></li>
              <li><Link href="/flash-sale" className="hover:text-primary">Flash Drop</Link></li>
              <li><Link href="/blog" className="hover:text-primary">Guides &amp; Journal</Link></li>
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
                    className="rounded-md border border-border px-2.5 py-1 text-[11px] text-secondary hover:border-border-strong hover:text-primary transition-colors"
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
                <div className="relative h-16 w-16 shrink-0 overflow-hidden rounded-md border border-border bg-subtle">
                  <Image
                    src={item.image || `/api/placeholder?title=${encodeURIComponent(item.title)}`}
                    alt={item.title}
                    fill
                    loading="lazy"
                    unoptimized={!item.image}
                    sizes="64px"
                    className="object-cover"
                  />
                </div>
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
                      aria-label={`Remove ${item.title} from bag`}
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  </div>
                  <p className="mt-0.5 font-mono text-[10px] text-muted">{item.variantName}</p>
                  <div className="mt-2 flex items-center justify-between">
                    <div className="inline-flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => updateCartQty(item.variantId, item.quantity - 1)}
                        aria-label={`Decrease quantity of ${item.title}`}
                        className="inline-flex h-6 w-6 items-center justify-center rounded-sm border border-border bg-canvas"
                      >
                        <Minus className="h-3 w-3" aria-hidden="true" />
                      </button>
                      <span className="w-6 text-center text-xs tabular-nums">{item.quantity}</span>
                      <button
                        type="button"
                        onClick={() => updateCartQty(item.variantId, item.quantity + 1)}
                        aria-label={`Increase quantity of ${item.title}`}
                        className="inline-flex h-6 w-6 items-center justify-center rounded-sm border border-border bg-canvas"
                      >
                        <Plus className="h-3 w-3" aria-hidden="true" />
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
