"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  LogOut,
  Package,
  Shield,
  UserCircle,
  Truck,
  KeyRound,
  CheckCircle2,
} from "lucide-react";
import { CurrencyDisplay } from "@/components/shared/CurrencyDisplay";
import {
  Breadcrumb,
  Button,
  Badge,
  EmptyState,
  Skeleton,
  Tabs,
  Input,
  Textarea,
  FileUpload,
  useToast,
} from "@/components/ui";
import { formatDateTime } from "@/lib/utils";

interface AccountUser {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  address: string | null;
  city: string | null;
  avatar: string | null;
  isAdmin: boolean;
}

interface AccountOrder {
  id: string;
  orderNumber: string;
  subtotal: number;
  shippingFee: number;
  discountTotal: number;
  grandTotal: number;
  status: string;
  paymentMethod: string;
  paymentStatus: string;
  courierName: string | null;
  trackingCode: string | null;
  shippingAddress: string;
  shippingCity: string;
  createdAt: string;
  items: Array<{
    id: string;
    productTitle: string;
    variantName: string;
    sku: string;
    quantity: number;
    unitPrice: number;
    lineTotal: number;
  }>;
}

const statusVariant = (s: string) => {
  if (s === "DELIVERED" || s === "PAID") return "success" as const;
  if (s === "CANCELLED" || s === "RETURNED" || s === "REFUNDED") return "danger" as const;
  if (s === "SHIPPED" || s === "CONFIRMED") return "info" as const;
  return "warning" as const;
};

export default function CustomerAccountPage() {
  const router = useRouter();
  const { toast } = useToast();

  const [activeTab, setActiveTab] = useState("orders");
  const [user, setUser] = useState<AccountUser | null>(null);
  const [orders, setOrders] = useState<AccountOrder[]>([]);
  const [loading, setLoading] = useState(true);

  // Profile form state
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [address, setAddress] = useState("");
  const [city, setCity] = useState("");
  const [avatar, setAvatar] = useState("");
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [savingProfile, setSavingProfile] = useState(false);

  const loadAccount = useCallback(async () => {
    setLoading(true);
    try {
      const [meRes, ordRes] = await Promise.all([
        fetch("/api/auth/me", { cache: "no-store" }),
        fetch("/api/storefront/account/orders", { cache: "no-store" }),
      ]);
      const meData = await meRes.json();
      const ordData = ordRes.ok ? await ordRes.json() : { orders: [] };
      const u: AccountUser | null = meData.user || null;
      setUser(u);
      setOrders(ordData.orders || []);
      if (u) {
        setName(u.name || "");
        setPhone(u.phone || "");
        setAddress(u.address || "");
        setCity(u.city || "");
        setAvatar(u.avatar || "");
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadAccount();
  }, [loadAccount]);

  const handleLogout = async () => {
    await fetch("/api/auth/logout", { method: "POST" });
    window.dispatchEvent(new Event("voltgear-auth-changed"));
    toast({ type: "info", title: "Signed out" });
    router.push("/");
    router.refresh();
  };

  const handleProfileSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingProfile(true);
    try {
      const res = await fetch("/api/storefront/account/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          phone: phone || null,
          address: address || null,
          city: city || null,
          avatar: avatar || null,
          ...(newPassword.trim() ? { currentPassword, newPassword } : {}),
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to update profile");
      setUser(data.user);
      setCurrentPassword("");
      setNewPassword("");
      window.dispatchEvent(new Event("voltgear-auth-changed"));
      toast({ type: "success", title: "Profile updated", description: "Your account details have been saved." });
      router.refresh();
    } catch (err) {
      toast({
        type: "error",
        title: "Update failed",
        description: err instanceof Error ? err.message : "Error",
      });
    } finally {
      setSavingProfile(false);
    }
  };

  if (loading) {
    return (
      <div className="mx-auto max-w-5xl px-4 py-10 space-y-4">
        <Skeleton className="h-24 w-full" />
        <Skeleton className="h-64 w-full" />
      </div>
    );
  }

  if (!user) {
    return (
      <div className="mx-auto max-w-md px-4 py-14 text-center space-y-4">
        <div className="rounded-lg border border-border bg-surface p-8 space-y-4">
          <UserCircle className="mx-auto h-10 w-10 text-muted" />
          <h1 className="text-xl font-bold text-primary">Sign in to your account</h1>
          <p className="text-xs text-muted">
            View your full order history, edit saved shipping details, or track a guest order.
          </p>
          <div className="flex flex-wrap justify-center gap-2 pt-2">
            <Link href="/login">
              <Button size="sm">Sign In</Button>
            </Link>
            <Link href="/register">
              <Button variant="outline" size="sm">
                Create Account
              </Button>
            </Link>
            <Link href="/track-order">
              <Button variant="ghost" size="sm">
                Track Guest Order
              </Button>
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-5xl px-4 py-8 space-y-6">
      {/* Account Header */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-lg border border-border bg-surface p-5">
        <div className="flex items-center gap-4">
          {user.avatar ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={user.avatar}
              alt={user.name}
              className="h-14 w-14 rounded-full border border-border object-cover bg-subtle"
            />
          ) : (
            <div className="flex h-14 w-14 items-center justify-center rounded-full border border-border bg-subtle text-lg font-bold text-primary">
              {user.name.slice(0, 1).toUpperCase()}
            </div>
          )}
          <div className="space-y-0.5">
            <Breadcrumb items={[{ label: "Home", href: "/" }, { label: "My Account" }]} />
            <h1 className="text-xl font-bold tracking-tight text-primary">{user.name}</h1>
            <p className="text-xs text-muted">
              {user.email} {user.phone ? `• ${user.phone}` : ""}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {user.isAdmin && (
            <Link href="/admin">
              <Button variant="outline" size="sm">
                <Shield className="h-4 w-4" />
                Admin Console
              </Button>
            </Link>
          )}
          <Button variant="outline" size="sm" onClick={handleLogout}>
            <LogOut className="h-4 w-4" />
            Sign Out
          </Button>
        </div>
      </div>

      {/* Tabs */}
      <Tabs
        activeTab={activeTab}
        onChange={setActiveTab}
        tabs={[
          { id: "orders", label: "Order History", count: orders.length, icon: <Package className="h-3.5 w-3.5" /> },
          { id: "profile", label: "Edit Profile & Password", icon: <UserCircle className="h-3.5 w-3.5" /> },
        ]}
      />

      {/* Tab 1: Order History */}
      {activeTab === "orders" && (
        <div className="space-y-4">
          {orders.length === 0 ? (
            <EmptyState
              title="No orders yet"
              description="Orders you place will appear here with live fulfillment tracking."
              action={
                <Link href="/products">
                  <Button size="sm">Explore Hardware</Button>
                </Link>
              }
            />
          ) : (
            orders.map((ord) => (
              <div
                key={ord.id}
                className="overflow-hidden rounded-lg border border-border bg-surface shadow-xs"
              >
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border bg-subtle/40 px-5 py-3 text-xs">
                  <div className="flex flex-wrap items-center gap-3">
                    <span className="font-mono font-bold text-primary">{ord.orderNumber}</span>
                    <span className="text-muted">{formatDateTime(ord.createdAt)}</span>
                    <Badge variant={statusVariant(ord.status)}>{ord.status}</Badge>
                    <Badge variant={statusVariant(ord.paymentStatus)}>
                      {ord.paymentMethod} • {ord.paymentStatus}
                    </Badge>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="text-sm font-bold text-primary">
                      <CurrencyDisplay amount={ord.grandTotal} />
                    </span>
                    <Link
                      href={`/track-order?orderNumber=${encodeURIComponent(ord.orderNumber)}`}
                      className="inline-flex items-center gap-1 rounded-md border border-border bg-surface px-2.5 py-1 text-[11px] font-medium text-secondary hover:text-primary"
                    >
                      <Truck className="h-3 w-3" />
                      Track
                    </Link>
                  </div>
                </div>

                <div className="divide-y divide-border px-5">
                  {ord.items.map((it) => (
                    <div key={it.id} className="flex items-center justify-between gap-3 py-3 text-xs">
                      <div className="min-w-0">
                        <div className="font-medium text-primary">{it.productTitle}</div>
                        <div className="font-mono text-[11px] text-muted">
                          {it.variantName} • SKU: {it.sku} • Qty {it.quantity}
                        </div>
                      </div>
                      <div className="font-semibold text-primary shrink-0">
                        <CurrencyDisplay amount={it.lineTotal} />
                      </div>
                    </div>
                  ))}
                </div>

                {(ord.courierName || ord.shippingAddress) && (
                  <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border bg-subtle/20 px-5 py-2.5 text-[11px] text-muted">
                    <span>
                      Ship to: {ord.shippingAddress}, {ord.shippingCity}
                    </span>
                    {ord.courierName && (
                      <span className="font-mono text-secondary">
                        Courier: {ord.courierName}
                        {ord.trackingCode ? ` (${ord.trackingCode})` : ""}
                      </span>
                    )}
                  </div>
                )}
              </div>
            ))
          )}
        </div>
      )}

      {/* Tab 2: Edit Profile & Password */}
      {activeTab === "profile" && (
        <form
          onSubmit={handleProfileSave}
          className="rounded-lg border border-border bg-surface p-6 shadow-xs space-y-5 max-w-2xl"
        >
          <div>
            <h2 className="text-base font-semibold text-primary">Personal & Delivery Information</h2>
            <p className="text-xs text-muted">
              Saved address and phone number automatically pre-fill during checkout.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Input
              label="Full Name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
            />
            <Input label="Email Address" value={user.email} disabled />
            <Input
              label="Phone Number"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="+8801XXXXXXXXX"
            />
            <Input
              label="City / District"
              value={city}
              onChange={(e) => setCity(e.target.value)}
              placeholder="Dhaka"
            />
          </div>

          <Textarea
            label="Default Shipping Address"
            value={address}
            onChange={(e) => setAddress(e.target.value)}
            placeholder="House, Road, Area..."
            rows={2}
          />

          <FileUpload
            label="Profile Avatar"
            value={avatar}
            onChange={setAvatar}
            preset="avatar"
            folder="voltgear/avatars"
          />

          <div className="border-t border-border pt-4 space-y-3">
            <div className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-secondary">
              <KeyRound className="h-3.5 w-3.5" />
              Change Password (Optional)
            </div>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Input
                label="Current Password"
                type="password"
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
              />
              <Input
                label="New Password"
                type="password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
              />
            </div>
          </div>

          <div className="flex justify-end">
            <Button type="submit" loading={savingProfile}>
              <CheckCircle2 className="h-4 w-4" />
              Save Profile Changes
            </Button>
          </div>
        </form>
      )}
    </div>
  );
}
