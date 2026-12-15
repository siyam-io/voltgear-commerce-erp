"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  LayoutDashboard,
  MonitorSmartphone,
  ShoppingCart,
  Package,
  FolderTree,
  Zap,
  Ticket,
  FileText,
  MessageSquare,
  Users,
  ShieldAlert,
  Settings,
  Palette,
  UserCircle,
  Sun,
  Moon,
  LogOut,
  Menu,
  X,
  ExternalLink,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useSite } from "@/components/shared/SiteProvider";
import { BrandLogo } from "@/components/shared/BrandLogo";
import type { AuthenticatedUser } from "@/lib/permissions";
import { hasPermission, RbacModule } from "@/lib/permissions";

interface NavItem {
  label: string;
  href: string;
  icon: React.ComponentType<{ className?: string }>;
  module: RbacModule;
}

const NAV_GROUPS: Array<{ title: string; items: NavItem[] }> = [
  {
    title: "Operations",
    items: [
      { label: "Dashboard", href: "/admin", icon: LayoutDashboard, module: "dashboard" },
      { label: "POS Terminal", href: "/admin/pos", icon: MonitorSmartphone, module: "pos" },
      { label: "Orders", href: "/admin/orders", icon: ShoppingCart, module: "orders" },
    ],
  },
  {
    title: "Catalog & Inventory",
    items: [
      { label: "Products & Stock", href: "/admin/products", icon: Package, module: "products" },
      { label: "Categories", href: "/admin/categories", icon: FolderTree, module: "categories" },
    ],
  },
  {
    title: "Growth & Content",
    items: [
      { label: "Flash Sales", href: "/admin/flash-sales", icon: Zap, module: "flash_sales" },
      { label: "Coupons", href: "/admin/coupons", icon: Ticket, module: "coupons" },
      { label: "Blog", href: "/admin/blog", icon: FileText, module: "blog" },
      { label: "Reviews", href: "/admin/reviews", icon: MessageSquare, module: "reviews" },
    ],
  },
  {
    title: "Administration",
    items: [
      { label: "Users", href: "/admin/users", icon: Users, module: "users" },
      { label: "Audit Logs", href: "/admin/audit-logs", icon: ShieldAlert, module: "audit_logs" },
      { label: "Theme Studio", href: "/admin/themes", icon: Palette, module: "settings" },
      { label: "Site Settings", href: "/admin/settings", icon: Settings, module: "settings" },
    ],
  },
];

export function AdminShell({
  user,
  children,
}: {
  user: AuthenticatedUser;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const { config, theme, toggleTheme } = useSite();
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleLogout = async () => {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/login");
    router.refresh();
  };

  const renderNav = () => (
    <div className="flex h-full flex-col">
      <div className="flex h-14 items-center justify-between border-b border-border px-4">
        <Link href="/admin" className="flex items-center">
          <BrandLogo size="sm" subtitle="ERP / POS Console" />
        </Link>
        <button
          type="button"
          onClick={() => setMobileOpen(false)}
          className="rounded-md p-1 text-muted hover:text-primary lg:hidden"
          aria-label="Close sidebar"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-5">
        {NAV_GROUPS.map((group) => {
          const visibleItems = group.items.filter((item) =>
            hasPermission(user, item.module, "read")
          );
          if (visibleItems.length === 0) return null;
          return (
            <div key={group.title} className="space-y-1">
              <div className="px-2.5 text-[10px] font-semibold uppercase tracking-widest text-muted">
                {group.title}
              </div>
              {visibleItems.map((item) => {
                const Icon = item.icon;
                const active =
                  item.href === "/admin"
                    ? pathname === "/admin"
                    : pathname.startsWith(item.href);
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setMobileOpen(false)}
                    className={cn(
                      "flex items-center gap-2.5 rounded-md px-2.5 py-2 text-xs font-medium transition-colors",
                      active
                        ? "bg-accent text-accent-foreground"
                        : "text-secondary hover:bg-subtle hover:text-primary"
                    )}
                  >
                    <Icon className="h-4 w-4 shrink-0" />
                    <span>{item.label}</span>
                  </Link>
                );
              })}
            </div>
          );
        })}
      </nav>

      <div className="border-t border-border p-3 space-y-1">
        <Link
          href="/admin/profile"
          onClick={() => setMobileOpen(false)}
          className={cn(
            "flex items-center gap-2.5 rounded-md px-2.5 py-2 text-xs font-medium transition-colors",
            pathname === "/admin/profile"
              ? "bg-accent text-accent-foreground"
              : "text-secondary hover:bg-subtle hover:text-primary"
          )}
        >
          <UserCircle className="h-4 w-4 shrink-0" />
          <div className="min-w-0 flex-1">
            <span className="block truncate font-medium">{user.name}</span>
            <span className="block truncate text-[10px] opacity-75">
              {user.role?.name || "Admin"}
            </span>
          </div>
        </Link>
        <button
          type="button"
          onClick={handleLogout}
          className="flex w-full items-center gap-2.5 rounded-md px-2.5 py-2 text-xs font-medium text-secondary hover:bg-status-danger-bg hover:text-status-danger transition-colors"
        >
          <LogOut className="h-4 w-4 shrink-0" />
          <span>Sign Out</span>
        </button>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-canvas">
      {/* Desktop Sidebar */}
      <aside className="no-print hidden w-60 shrink-0 border-r border-border bg-surface lg:block">
        <div className="sticky top-0 h-screen">{renderNav()}</div>
      </aside>

      {/* Mobile Sidebar Overlay */}
      {mobileOpen && (
        <div className="no-print fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-black/50"
            onClick={() => setMobileOpen(false)}
            aria-hidden="true"
          />
          <aside className="relative z-10 h-full w-64 border-r border-border bg-surface">
            {renderNav()}
          </aside>
        </div>
      )}

      {/* Main Content */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="no-print sticky top-0 z-30 flex h-14 items-center justify-between border-b border-border bg-surface/95 px-4 backdrop-blur-sm lg:px-6">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="rounded-md border border-border p-1.5 text-secondary hover:bg-subtle lg:hidden"
              aria-label="Open navigation menu"
            >
              <Menu className="h-4 w-4" />
            </button>
            <span className="font-mono text-xs text-muted hidden sm:inline">
              Currency: {config.branding.currency.code} ({config.branding.currency.symbol})
            </span>
          </div>

          <div className="flex items-center gap-2">
            <Link
              href="/"
              target="_blank"
              className="inline-flex h-8 items-center gap-1.5 rounded-md border border-border bg-surface px-2.5 text-xs font-medium text-secondary hover:bg-subtle hover:text-primary"
            >
              <span>Storefront</span>
              <ExternalLink className="h-3.5 w-3.5" />
            </Link>
            <button
              type="button"
              onClick={toggleTheme}
              className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-border bg-surface text-secondary hover:bg-subtle hover:text-primary"
              aria-label="Toggle color mode"
            >
              {theme === "dark" ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>
          </div>
        </header>

        <main className="flex-1 p-4 lg:p-6">{children}</main>
      </div>
    </div>
  );
}
