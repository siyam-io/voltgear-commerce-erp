"use client";

import React, { useCallback, useEffect, useState } from "react";
import {
  Palette,
  Truck,
  CreditCard,
  KeyRound,
  Phone,
  Share2,
  ShieldCheck,
  BarChart3,
  Mail,
  MessageSquare,
  Cloud,
  Plus,
  Trash2,
  Pencil,
  Send,
} from "lucide-react";
import { CrudPageShell } from "@/components/shared/CrudPageShell";
import { useSite } from "@/components/shared/SiteProvider";
import { CurrencyDisplay } from "@/components/shared/CurrencyDisplay";
import {
  Button,
  Input,
  Select,
  Textarea,
  Switch,
  Badge,
  Modal,
  FileUpload,
  useToast,
} from "@/components/ui";
import type { AllSiteSettings } from "@/lib/settings";
import { RBAC_MODULES } from "@/lib/permissions";

type TabKey =
  | "branding"
  | "shipping"
  | "payments"
  | "auth"
  | "contacts"
  | "social"
  | "roles"
  | "marketing"
  | "email"
  | "sms"
  | "cloudinary";

interface ShippingMethod {
  id: string;
  name: string;
  zone: string;
  baseFee: number;
  freeThreshold: number | null;
  estimatedDays: string;
  isActive: boolean;
  sortOrder: number;
}

interface SocialLink {
  id: string;
  platform: string;
  url: string;
  sortOrder: number;
  isActive: boolean;
}

interface RoleItem {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  isSystem: boolean;
  permissions: Array<{
    module: string;
    canRead: boolean;
    canCreate: boolean;
    canUpdate: boolean;
    canDelete: boolean;
  }>;
  _count?: { users: number };
}

interface NotificationTemplate {
  id: string;
  channel: "EMAIL" | "SMS";
  key: string;
  name: string;
  subject: string | null;
  body: string;
  isActive: boolean;
}

const NAV_TABS: Array<{ key: TabKey; label: string; icon: React.ComponentType<{ className?: string }> }> = [
  { key: "branding", label: "Branding & Currency", icon: Palette },
  { key: "shipping", label: "Shipping Zones", icon: Truck },
  { key: "payments", label: "Payments", icon: CreditCard },
  { key: "auth", label: "Authentication", icon: KeyRound },
  { key: "contacts", label: "Contacts", icon: Phone },
  { key: "social", label: "Social Links", icon: Share2 },
  { key: "roles", label: "Roles & Access", icon: ShieldCheck },
  { key: "marketing", label: "Marketing & Pixels", icon: BarChart3 },
  { key: "email", label: "Emails & SMTP", icon: Mail },
  { key: "sms", label: "SMS Gateway", icon: MessageSquare },
  { key: "cloudinary", label: "Cloudinary Media", icon: Cloud },
];

export default function AdminSettingsPage() {
  const { toast } = useToast();
  const { applyBrandingLive, refreshConfig } = useSite();

  const [activeTab, setActiveTab] = useState<TabKey>("branding");
  const [settings, setSettings] = useState<AllSiteSettings | null>(null);
  const [shipping, setShipping] = useState<ShippingMethod[]>([]);
  const [socials, setSocials] = useState<SocialLink[]>([]);
  const [roles, setRoles] = useState<RoleItem[]>([]);
  const [templates, setTemplates] = useState<NotificationTemplate[]>([]);
  const [saving, setSaving] = useState(false);

  // Sub-modals
  const [shipModal, setShipModal] = useState<Partial<ShippingMethod> | null>(null);
  const [socialModal, setSocialModal] = useState<Partial<SocialLink> | null>(null);
  const [roleModal, setRoleModal] = useState<{
    id?: string;
    name: string;
    description: string;
    permissions: Array<{
      module: string;
      canRead: boolean;
      canCreate: boolean;
      canUpdate: boolean;
      canDelete: boolean;
    }>;
  } | null>(null);
  const [tplModal, setTplModal] = useState<Partial<NotificationTemplate> | null>(null);
  const [testEmailTarget, setTestEmailTarget] = useState("admin@voltgear.com");
  const [testSmsTarget, setTestSmsTarget] = useState("+8801711004820");

  const loadAll = useCallback(async () => {
    const res = await fetch("/api/admin/settings", { cache: "no-store" });
    if (res.ok) {
      const d = await res.json();
      setSettings(d.settings);
      setShipping(d.shippingMethods || []);
      setSocials(d.socialLinks || []);
      setRoles(d.roles || []);
      setTemplates(d.templates || []);
    }
  }, []);

  useEffect(() => {
    void loadAll();
  }, [loadAll]);

  const saveGroup = async (group: keyof AllSiteSettings) => {
    if (!settings) return;
    setSaving(true);
    try {
      const res = await fetch("/api/admin/settings", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ group, data: settings[group] }),
      });
      if (!res.ok) throw new Error("Failed to save settings");
      if (group === "branding") {
        applyBrandingLive(settings.branding);
      }
      await refreshConfig();
      toast({ type: "success", title: "Settings saved", description: `Updated ${group} configuration.` });
    } catch (err) {
      toast({ type: "error", title: "Save failed", description: err instanceof Error ? err.message : "Error" });
    } finally {
      setSaving(false);
    }
  };

  const sendTest = async (action: "TEST_EMAIL" | "TEST_SMS", target: string) => {
    const res = await fetch("/api/admin/settings", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action, target }),
    });
    const d = await res.json();
    if (res.ok) {
      toast({ type: "success", title: d.message });
    } else {
      toast({ type: "error", title: d.error || "Test failed" });
    }
  };

  const saveShipping = async () => {
    if (!shipModal) return;
    const isEdit = Boolean(shipModal.id);
    const res = await fetch("/api/admin/settings/shipping", {
      method: isEdit ? "PATCH" : "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        ...shipModal,
        baseFee: Number(shipModal.baseFee ?? 0),
        freeThreshold: shipModal.freeThreshold ? Number(shipModal.freeThreshold) : null,
        sortOrder: Number(shipModal.sortOrder ?? 0),
        isActive: shipModal.isActive ?? true,
      }),
    });
    if (res.ok) {
      toast({ type: "success", title: isEdit ? "Shipping method updated" : "Shipping method added" });
      setShipModal(null);
      await loadAll();
      await refreshConfig();
    }
  };

  const deleteShipping = async (id: string) => {
    await fetch(`/api/admin/settings/shipping?id=${id}`, { method: "DELETE" });
    toast({ type: "success", title: "Shipping method removed" });
    await loadAll();
    await refreshConfig();
  };

  const saveSocial = async () => {
    if (!socialModal) return;
    const isEdit = Boolean(socialModal.id);
    const res = await fetch("/api/admin/settings/social", {
      method: isEdit ? "PATCH" : "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        ...socialModal,
        sortOrder: Number(socialModal.sortOrder ?? 0),
        isActive: socialModal.isActive ?? true,
      }),
    });
    if (res.ok) {
      toast({ type: "success", title: "Social link saved" });
      setSocialModal(null);
      await loadAll();
      await refreshConfig();
    }
  };

  const deleteSocial = async (id: string) => {
    await fetch(`/api/admin/settings/social?id=${id}`, { method: "DELETE" });
    toast({ type: "success", title: "Social link removed" });
    await loadAll();
    await refreshConfig();
  };

  const openRoleEditor = (role?: RoleItem) => {
    const permMap = new Map(role?.permissions.map((p) => [p.module, p]) ?? []);
    setRoleModal({
      id: role?.id,
      name: role?.name ?? "",
      description: role?.description ?? "",
      permissions: RBAC_MODULES.map((m) => {
        const existing = permMap.get(m.key);
        return {
          module: m.key,
          canRead: existing?.canRead ?? false,
          canCreate: existing?.canCreate ?? false,
          canUpdate: existing?.canUpdate ?? false,
          canDelete: existing?.canDelete ?? false,
        };
      }),
    });
  };

  const saveRole = async () => {
    if (!roleModal) return;
    const res = await fetch("/api/admin/settings/roles", {
      method: roleModal.id ? "PATCH" : "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(roleModal),
    });
    if (res.ok) {
      toast({ type: "success", title: "Role & permissions saved" });
      setRoleModal(null);
      await loadAll();
    } else {
      toast({ type: "error", title: "Failed to save role" });
    }
  };

  const deleteRole = async (id: string) => {
    const res = await fetch(`/api/admin/settings/roles?id=${id}`, { method: "DELETE" });
    const d = await res.json();
    if (!res.ok) {
      toast({ type: "error", title: d.error || "Cannot delete role" });
    } else {
      toast({ type: "success", title: "Role deleted" });
      await loadAll();
    }
  };

  const saveTemplate = async () => {
    if (!tplModal) return;
    const res = await fetch("/api/admin/settings/templates", {
      method: tplModal.id ? "PATCH" : "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...tplModal, isActive: tplModal.isActive ?? true }),
    });
    if (res.ok) {
      toast({ type: "success", title: "Notification template saved" });
      setTplModal(null);
      await loadAll();
    }
  };

  if (!settings) {
    return (
      <CrudPageShell title="Site Settings" description="Loading configuration...">
        <div className="h-48 rounded-lg border border-border bg-surface animate-pulse" />
      </CrudPageShell>
    );
  }

  return (
    <CrudPageShell
      title="Site Settings"
      description="Configure branding, live design tokens, currency, shipping, SSLCommerz payments, RBAC, pixels, SMTP, and SMS."
      breadcrumbs={[{ label: "Admin", href: "/admin" }, { label: "Site Settings" }]}
    >
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        {/* Settings Module Navigation */}
        <div className="lg:col-span-3">
          <div className="rounded-lg border border-border bg-surface p-2 space-y-0.5">
            {NAV_TABS.map((t) => {
              const Icon = t.icon;
              const active = activeTab === t.key;
              return (
                <button
                  key={t.key}
                  type="button"
                  onClick={() => setActiveTab(t.key)}
                  className={`flex w-full items-center gap-2.5 rounded-md px-3 py-2 text-xs font-medium transition-colors ${
                    active
                      ? "bg-accent text-accent-foreground"
                      : "text-secondary hover:bg-subtle hover:text-primary"
                  }`}
                >
                  <Icon className="h-4 w-4 shrink-0" />
                  <span>{t.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Active Module Content */}
        <div className="lg:col-span-9 rounded-lg border border-border bg-surface p-5 shadow-xs space-y-5">
          {/* 1. BRANDING & CURRENCY */}
          {activeTab === "branding" && (
            <div className="space-y-5">
              <div>
                <h2 className="text-base font-semibold text-primary">Branding, Theme Tokens & Currency</h2>
                <p className="text-xs text-muted">
                  Runtime design token and currency changes apply instantly across Storefront, POS, and Invoices.
                </p>
              </div>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <Input
                  label="Store Name"
                  value={settings.branding.storeName}
                  onChange={(e) =>
                    setSettings({ ...settings, branding: { ...settings.branding, storeName: e.target.value } })
                  }
                />
                <Input
                  label="Tagline"
                  value={settings.branding.tagline}
                  onChange={(e) =>
                    setSettings({ ...settings, branding: { ...settings.branding, tagline: e.target.value } })
                  }
                />
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <FileUpload
                  label="Light Mode Logo"
                  value={settings.branding.lightLogo}
                  onChange={(v) => setSettings({ ...settings, branding: { ...settings.branding, lightLogo: v } })}
                  preset="logo"
                  folder="voltgear/branding"
                />
                <FileUpload
                  label="Dark Mode Logo"
                  value={settings.branding.darkLogo}
                  onChange={(v) => setSettings({ ...settings, branding: { ...settings.branding, darkLogo: v } })}
                  preset="logo"
                  folder="voltgear/branding"
                />
              </div>

              <div className="border-t border-border pt-4 space-y-3">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-secondary">
                  Design Token Customizer
                </h3>
                <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
                  <div className="space-y-1.5">
                    <label className="block text-xs font-medium text-secondary">Primary Color</label>
                    <input
                      type="color"
                      value={settings.branding.primaryColor}
                      onChange={(e) =>
                        setSettings({ ...settings, branding: { ...settings.branding, primaryColor: e.target.value } })
                      }
                      className="h-9 w-full cursor-pointer rounded-md border border-border-strong bg-surface p-1"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label className="block text-xs font-medium text-secondary">Accent Color</label>
                    <input
                      type="color"
                      value={settings.branding.accentColor}
                      onChange={(e) =>
                        setSettings({ ...settings, branding: { ...settings.branding, accentColor: e.target.value } })
                      }
                      className="h-9 w-full cursor-pointer rounded-md border border-border-strong bg-surface p-1"
                    />
                  </div>
                  <Select
                    label="Radius Scale"
                    value={settings.branding.radiusPreset}
                    onChange={(e) =>
                      setSettings({
                        ...settings,
                        branding: {
                          ...settings.branding,
                          radiusPreset: e.target.value as "sharp" | "balanced" | "rounded",
                        },
                      })
                    }
                    options={[
                      { value: "sharp", label: "Sharp (2px-4px)" },
                      { value: "balanced", label: "Balanced (4px-10px)" },
                      { value: "rounded", label: "Rounded (6px-16px)" },
                    ]}
                  />
                  <Select
                    label="Default Theme"
                    value={settings.branding.defaultTheme}
                    onChange={(e) =>
                      setSettings({
                        ...settings,
                        branding: { ...settings.branding, defaultTheme: e.target.value as "light" | "dark" },
                      })
                    }
                    options={[
                      { value: "light", label: "Light Mode" },
                      { value: "dark", label: "Dark Mode" },
                    ]}
                  />
                </div>
              </div>

              <div className="border-t border-border pt-4 space-y-3">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-secondary">
                  Dynamic Currency Manager
                </h3>
                <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
                  <Input
                    label="Currency Code"
                    value={settings.branding.currency.code}
                    onChange={(e) =>
                      setSettings({
                        ...settings,
                        branding: {
                          ...settings.branding,
                          currency: { ...settings.branding.currency, code: e.target.value.toUpperCase() },
                        },
                      })
                    }
                    placeholder="BDT"
                  />
                  <Input
                    label="Symbol"
                    value={settings.branding.currency.symbol}
                    onChange={(e) =>
                      setSettings({
                        ...settings,
                        branding: {
                          ...settings.branding,
                          currency: { ...settings.branding.currency, symbol: e.target.value },
                        },
                      })
                    }
                    placeholder="৳"
                  />
                  <Select
                    label="Symbol Position"
                    value={settings.branding.currency.position}
                    onChange={(e) =>
                      setSettings({
                        ...settings,
                        branding: {
                          ...settings.branding,
                          currency: {
                            ...settings.branding.currency,
                            position: e.target.value as "BEFORE" | "AFTER",
                          },
                        },
                      })
                    }
                    options={[
                      { value: "BEFORE", label: "Before (৳1,500)" },
                      { value: "AFTER", label: "After (1,500৳)" },
                    ]}
                  />
                  <Input
                    label="Decimal Places"
                    type="number"
                    min={0}
                    max={2}
                    value={settings.branding.currency.decimals}
                    onChange={(e) =>
                      setSettings({
                        ...settings,
                        branding: {
                          ...settings.branding,
                          currency: { ...settings.branding.currency, decimals: Number(e.target.value) },
                        },
                      })
                    }
                  />
                </div>
              </div>

              <div className="flex justify-end">
                <Button loading={saving} onClick={() => saveGroup("branding")}>
                  Save Branding & Currency
                </Button>
              </div>
            </div>
          )}

          {/* 2. SHIPPING */}
          {activeTab === "shipping" && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-base font-semibold text-primary">Delivery Zones & Shipping Methods</h2>
                  <p className="text-xs text-muted">Configure delivery fees, free thresholds, and ETA.</p>
                </div>
                <Button
                  size="sm"
                  onClick={() =>
                    setShipModal({ name: "", zone: "Dhaka Metro", baseFee: 70, freeThreshold: 5000, estimatedDays: "1-2 Days", isActive: true, sortOrder: shipping.length + 1 })
                  }
                >
                  <Plus className="h-4 w-4" /> Add Zone
                </Button>
              </div>
              <div className="divide-y divide-border rounded-md border border-border">
                {shipping.map((s) => (
                  <div key={s.id} className="flex items-center justify-between gap-3 p-3.5 text-xs">
                    <div>
                      <div className="font-semibold text-primary">{s.name}</div>
                      <div className="text-muted">
                        {s.zone} • {s.estimatedDays} • Fee: <CurrencyDisplay amount={s.baseFee} />
                        {s.freeThreshold !== null && (
                          <span> (Free over <CurrencyDisplay amount={s.freeThreshold} />)</span>
                        )}
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <Badge variant={s.isActive ? "success" : "neutral"}>
                        {s.isActive ? "Active" : "Disabled"}
                      </Badge>
                      <Button variant="ghost" size="icon" onClick={() => setShipModal(s)}>
                        <Pencil className="h-3.5 w-3.5" />
                      </Button>
                      <Button variant="ghost" size="icon" onClick={() => deleteShipping(s.id)}>
                        <Trash2 className="h-3.5 w-3.5 text-status-danger" />
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* 3. PAYMENTS */}
          {activeTab === "payments" && (
            <div className="space-y-5">
              <h2 className="text-base font-semibold text-primary">Payment Gateways</h2>
              <div className="space-y-4 rounded-md border border-border p-4">
                <Switch
                  checked={settings.payments.codEnabled}
                  onChange={(v) => setSettings({ ...settings, payments: { ...settings.payments, codEnabled: v } })}
                  label="Cash on Delivery (COD)"
                  description="Allow customers to pay upon physical delivery."
                />
                <Input
                  label="COD Instructions"
                  value={settings.payments.codInstructions}
                  onChange={(e) =>
                    setSettings({ ...settings, payments: { ...settings.payments, codInstructions: e.target.value } })
                  }
                />
              </div>

              <div className="space-y-4 rounded-md border border-border p-4">
                <Switch
                  checked={settings.payments.sslcommerzEnabled}
                  onChange={(v) =>
                    setSettings({ ...settings, payments: { ...settings.payments, sslcommerzEnabled: v } })
                  }
                  label="SSLCommerz Gateway"
                  description="Cards, bKash, Nagad, Rocket, and net-banking checkout."
                />
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <Input
                    label="Store ID"
                    value={settings.payments.sslcommerzStoreId}
                    onChange={(e) =>
                      setSettings({
                        ...settings,
                        payments: { ...settings.payments, sslcommerzStoreId: e.target.value },
                      })
                    }
                  />
                  <Input
                    label="Store Password"
                    type="password"
                    value={settings.payments.sslcommerzStorePassword}
                    onChange={(e) =>
                      setSettings({
                        ...settings,
                        payments: { ...settings.payments, sslcommerzStorePassword: e.target.value },
                      })
                    }
                  />
                </div>
                <Switch
                  checked={settings.payments.sslcommerzSandbox}
                  onChange={(v) =>
                    setSettings({ ...settings, payments: { ...settings.payments, sslcommerzSandbox: v } })
                  }
                  label="Sandbox Test Mode"
                />
              </div>

              <div className="space-y-3 rounded-md border border-border p-4">
                <Switch
                  checked={settings.payments.mfsEnabled}
                  onChange={(v) => setSettings({ ...settings, payments: { ...settings.payments, mfsEnabled: v } })}
                  label="Manual MFS (bKash / Nagad)"
                />
                <Input
                  label="MFS Instructions"
                  value={settings.payments.mfsInstructions}
                  onChange={(e) =>
                    setSettings({ ...settings, payments: { ...settings.payments, mfsInstructions: e.target.value } })
                  }
                />
              </div>

              <div className="flex justify-end">
                <Button loading={saving} onClick={() => saveGroup("payments")}>
                  Save Payment Settings
                </Button>
              </div>
            </div>
          )}

          {/* 4. AUTHENTICATION */}
          {activeTab === "auth" && (
            <div className="space-y-4">
              <h2 className="text-base font-semibold text-primary">Authentication & Checkout Rules</h2>
              <Switch
                checked={settings.auth.allowRegistration}
                onChange={(v) => setSettings({ ...settings, auth: { ...settings.auth, allowRegistration: v } })}
                label="Allow Customer Registration"
              />
              <Switch
                checked={settings.auth.allowGuestCheckout}
                onChange={(v) => setSettings({ ...settings, auth: { ...settings.auth, allowGuestCheckout: v } })}
                label="Allow Guest Checkout (No Login Required)"
              />
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <Input
                  label="JWT Session TTL (Hours)"
                  type="number"
                  value={settings.auth.jwtTtlHours}
                  onChange={(e) =>
                    setSettings({ ...settings, auth: { ...settings.auth, jwtTtlHours: Number(e.target.value) } })
                  }
                />
                <Input
                  label="Minimum Password Length"
                  type="number"
                  value={settings.auth.minPasswordLength}
                  onChange={(e) =>
                    setSettings({
                      ...settings,
                      auth: { ...settings.auth, minPasswordLength: Number(e.target.value) },
                    })
                  }
                />
                <Input
                  label="Google OAuth Client ID"
                  value={settings.auth.googleClientId}
                  onChange={(e) =>
                    setSettings({ ...settings, auth: { ...settings.auth, googleClientId: e.target.value } })
                  }
                />
                <Input
                  label="Facebook App ID"
                  value={settings.auth.facebookAppId}
                  onChange={(e) =>
                    setSettings({ ...settings, auth: { ...settings.auth, facebookAppId: e.target.value } })
                  }
                />
              </div>
              <div className="flex justify-end">
                <Button loading={saving} onClick={() => saveGroup("auth")}>
                  Save Authentication Rules
                </Button>
              </div>
            </div>
          )}

          {/* 5. CONTACTS */}
          {activeTab === "contacts" && (
            <div className="space-y-4">
              <h2 className="text-base font-semibold text-primary">Store Contacts & Location</h2>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <Input
                  label="Support Phone"
                  value={settings.contacts.phone}
                  onChange={(e) =>
                    setSettings({ ...settings, contacts: { ...settings.contacts, phone: e.target.value } })
                  }
                />
                <Input
                  label="Support Email"
                  value={settings.contacts.supportEmail}
                  onChange={(e) =>
                    setSettings({ ...settings, contacts: { ...settings.contacts, supportEmail: e.target.value } })
                  }
                />
                <Input
                  label="WhatsApp Number"
                  value={settings.contacts.whatsappNumber}
                  onChange={(e) =>
                    setSettings({ ...settings, contacts: { ...settings.contacts, whatsappNumber: e.target.value } })
                  }
                />
                <Input
                  label="Business Hours"
                  value={settings.contacts.businessHours}
                  onChange={(e) =>
                    setSettings({ ...settings, contacts: { ...settings.contacts, businessHours: e.target.value } })
                  }
                />
              </div>
              <Input
                label="Physical Store Address"
                value={settings.contacts.address}
                onChange={(e) =>
                  setSettings({ ...settings, contacts: { ...settings.contacts, address: e.target.value } })
                }
              />
              <Input
                label="Map Embed / Directions URL"
                value={settings.contacts.mapEmbedUrl}
                onChange={(e) =>
                  setSettings({ ...settings, contacts: { ...settings.contacts, mapEmbedUrl: e.target.value } })
                }
              />
              <div className="flex justify-end">
                <Button loading={saving} onClick={() => saveGroup("contacts")}>
                  Save Contact Details
                </Button>
              </div>
            </div>
          )}

          {/* 6. SOCIAL LINKS */}
          {activeTab === "social" && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-base font-semibold text-primary">Social Links</h2>
                <Button
                  size="sm"
                  onClick={() =>
                    setSocialModal({ platform: "Facebook", url: "https://", sortOrder: socials.length + 1, isActive: true })
                  }
                >
                  <Plus className="h-4 w-4" /> Add Link
                </Button>
              </div>
              <div className="divide-y divide-border rounded-md border border-border">
                {socials.map((s) => (
                  <div key={s.id} className="flex items-center justify-between p-3 text-xs">
                    <div>
                      <span className="font-semibold text-primary">{s.platform}</span>
                      <span className="ml-2 text-muted">{s.url}</span>
                    </div>
                    <div className="flex items-center gap-1">
                      <Button variant="ghost" size="icon" onClick={() => setSocialModal(s)}>
                        <Pencil className="h-3.5 w-3.5" />
                      </Button>
                      <Button variant="ghost" size="icon" onClick={() => deleteSocial(s.id)}>
                        <Trash2 className="h-3.5 w-3.5 text-status-danger" />
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* 7. ROLES & RBAC */}
          {activeTab === "roles" && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-base font-semibold text-primary">Roles & Access Matrix (RBAC)</h2>
                  <p className="text-xs text-muted">Granular read/create/update/delete permissions per module.</p>
                </div>
                <Button size="sm" onClick={() => openRoleEditor()}>
                  <Plus className="h-4 w-4" /> Create Role
                </Button>
              </div>
              <div className="divide-y divide-border rounded-md border border-border">
                {roles.map((r) => (
                  <div key={r.id} className="flex items-center justify-between p-3.5 text-xs">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-semibold text-primary">{r.name}</span>
                        {r.isSystem && <Badge variant="info">System</Badge>}
                        <Badge variant="neutral">{r._count?.users ?? 0} users</Badge>
                      </div>
                      <p className="text-muted mt-0.5">{r.description}</p>
                    </div>
                    <div className="flex items-center gap-1">
                      <Button variant="outline" size="sm" onClick={() => openRoleEditor(r)}>
                        Edit Matrix
                      </Button>
                      {!r.isSystem && (
                        <Button variant="ghost" size="icon" onClick={() => deleteRole(r.id)}>
                          <Trash2 className="h-3.5 w-3.5 text-status-danger" />
                        </Button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* 8. MARKETING & PIXELS */}
          {activeTab === "marketing" && (
            <div className="space-y-4">
              <h2 className="text-base font-semibold text-primary">Marketing & Analytics Pixels</h2>
              <Switch
                checked={settings.marketing.active}
                onChange={(v) => setSettings({ ...settings, marketing: { ...settings.marketing, active: v } })}
                label="Enable Pixel Script Injection on Storefront"
              />
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <Input
                  label="Facebook Pixel ID"
                  value={settings.marketing.facebookPixelId}
                  onChange={(e) =>
                    setSettings({ ...settings, marketing: { ...settings.marketing, facebookPixelId: e.target.value } })
                  }
                />
                <Input
                  label="Facebook CAPI Token"
                  type="password"
                  value={settings.marketing.facebookCapiToken}
                  onChange={(e) =>
                    setSettings({
                      ...settings,
                      marketing: { ...settings.marketing, facebookCapiToken: e.target.value },
                    })
                  }
                />
                <Input
                  label="Google Analytics 4 (G-XXXX)"
                  value={settings.marketing.ga4MeasurementId}
                  onChange={(e) =>
                    setSettings({
                      ...settings,
                      marketing: { ...settings.marketing, ga4MeasurementId: e.target.value },
                    })
                  }
                />
                <Input
                  label="Google Tag Manager (GTM-XXXX)"
                  value={settings.marketing.gtmContainerId}
                  onChange={(e) =>
                    setSettings({ ...settings, marketing: { ...settings.marketing, gtmContainerId: e.target.value } })
                  }
                />
                <Input
                  label="TikTok Pixel ID"
                  value={settings.marketing.tiktokPixelId}
                  onChange={(e) =>
                    setSettings({ ...settings, marketing: { ...settings.marketing, tiktokPixelId: e.target.value } })
                  }
                />
              </div>
              <Textarea
                label="Custom Verification Meta Tags"
                value={settings.marketing.verificationMetaTags}
                onChange={(e) =>
                  setSettings({
                    ...settings,
                    marketing: { ...settings.marketing, verificationMetaTags: e.target.value },
                  })
                }
                rows={2}
              />
              <div className="flex justify-end">
                <Button loading={saving} onClick={() => saveGroup("marketing")}>
                  Save Marketing Pixels
                </Button>
              </div>
            </div>
          )}

          {/* 9. EMAILS & SMTP */}
          {activeTab === "email" && (
            <div className="space-y-5">
              <h2 className="text-base font-semibold text-primary">SMTP Mailer & Email Templates</h2>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <Input
                  label="SMTP Host"
                  value={settings.email.smtpHost}
                  onChange={(e) => setSettings({ ...settings, email: { ...settings.email, smtpHost: e.target.value } })}
                />
                <Input
                  label="Port"
                  type="number"
                  value={settings.email.smtpPort}
                  onChange={(e) =>
                    setSettings({ ...settings, email: { ...settings.email, smtpPort: Number(e.target.value) } })
                  }
                />
                <Input
                  label="SMTP Username"
                  value={settings.email.smtpUser}
                  onChange={(e) => setSettings({ ...settings, email: { ...settings.email, smtpUser: e.target.value } })}
                />
                <Input
                  label="SMTP Password"
                  type="password"
                  value={settings.email.smtpPass}
                  onChange={(e) => setSettings({ ...settings, email: { ...settings.email, smtpPass: e.target.value } })}
                />
                <Input
                  label="From Name"
                  value={settings.email.fromName}
                  onChange={(e) => setSettings({ ...settings, email: { ...settings.email, fromName: e.target.value } })}
                />
                <Input
                  label="From Email"
                  value={settings.email.fromEmail}
                  onChange={(e) =>
                    setSettings({ ...settings, email: { ...settings.email, fromEmail: e.target.value } })
                  }
                />
              </div>
              <div className="flex flex-wrap items-end justify-between gap-3 border-t border-border pt-3">
                <div className="flex items-end gap-2">
                  <Input
                    label="Send Test Email To"
                    value={testEmailTarget}
                    onChange={(e) => setTestEmailTarget(e.target.value)}
                  />
                  <Button variant="outline" size="sm" onClick={() => sendTest("TEST_EMAIL", testEmailTarget)}>
                    <Send className="h-3.5 w-3.5" /> Test
                  </Button>
                </div>
                <Button loading={saving} onClick={() => saveGroup("email")}>
                  Save SMTP Config
                </Button>
              </div>

              <div className="border-t border-border pt-4 space-y-2.5">
                <div className="flex items-center justify-between">
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-secondary">
                    Email Templates
                  </h3>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() =>
                      setTplModal({ channel: "EMAIL", key: "", name: "", subject: "", body: "", isActive: true })
                    }
                  >
                    <Plus className="h-3.5 w-3.5" /> Add Template
                  </Button>
                </div>
                {templates
                  .filter((t) => t.channel === "EMAIL")
                  .map((t) => (
                    <div key={t.id} className="flex items-center justify-between rounded-md border border-border p-3 text-xs">
                      <div>
                        <div className="font-semibold text-primary">{t.name}</div>
                        <div className="font-mono text-[11px] text-muted">{t.key} • {t.subject}</div>
                      </div>
                      <Button variant="ghost" size="icon" onClick={() => setTplModal(t)}>
                        <Pencil className="h-3.5 w-3.5" />
                      </Button>
                    </div>
                  ))}
              </div>
            </div>
          )}

          {/* 10. SMS GATEWAY */}
          {activeTab === "sms" && (
            <div className="space-y-5">
              <h2 className="text-base font-semibold text-primary">SMS Gateway & Templates</h2>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <Input
                  label="Provider Name"
                  value={settings.sms.providerName}
                  onChange={(e) => setSettings({ ...settings, sms: { ...settings.sms, providerName: e.target.value } })}
                />
                <Input
                  label="Endpoint URL"
                  value={settings.sms.endpointUrl}
                  onChange={(e) => setSettings({ ...settings, sms: { ...settings.sms, endpointUrl: e.target.value } })}
                />
                <Input
                  label="API Key"
                  type="password"
                  value={settings.sms.apiKey}
                  onChange={(e) => setSettings({ ...settings, sms: { ...settings.sms, apiKey: e.target.value } })}
                />
                <Input
                  label="Sender ID"
                  value={settings.sms.senderId}
                  onChange={(e) => setSettings({ ...settings, sms: { ...settings.sms, senderId: e.target.value } })}
                />
              </div>
              <Textarea
                label="HTTP JSON Payload Mapping"
                value={settings.sms.payloadTemplate}
                onChange={(e) =>
                  setSettings({ ...settings, sms: { ...settings.sms, payloadTemplate: e.target.value } })
                }
                rows={2}
              />
              <div className="flex flex-wrap items-end justify-between gap-3 border-t border-border pt-3">
                <div className="flex items-end gap-2">
                  <Input
                    label="Send Test SMS To"
                    value={testSmsTarget}
                    onChange={(e) => setTestSmsTarget(e.target.value)}
                  />
                  <Button variant="outline" size="sm" onClick={() => sendTest("TEST_SMS", testSmsTarget)}>
                    <Send className="h-3.5 w-3.5" /> Test
                  </Button>
                </div>
                <Button loading={saving} onClick={() => saveGroup("sms")}>
                  Save SMS Config
                </Button>
              </div>

              <div className="border-t border-border pt-4 space-y-2.5">
                <div className="flex items-center justify-between">
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-secondary">
                    SMS Templates
                  </h3>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => setTplModal({ channel: "SMS", key: "", name: "", body: "", isActive: true })}
                  >
                    <Plus className="h-3.5 w-3.5" /> Add Template
                  </Button>
                </div>
                {templates
                  .filter((t) => t.channel === "SMS")
                  .map((t) => (
                    <div key={t.id} className="flex items-center justify-between rounded-md border border-border p-3 text-xs">
                      <div>
                        <div className="font-semibold text-primary">{t.name}</div>
                        <div className="font-mono text-[11px] text-muted">{t.key}</div>
                      </div>
                      <Button variant="ghost" size="icon" onClick={() => setTplModal(t)}>
                        <Pencil className="h-3.5 w-3.5" />
                      </Button>
                    </div>
                  ))}
              </div>
            </div>
          )}

          {/* 11. CLOUDINARY MEDIA */}
          {activeTab === "cloudinary" && (
            <div className="space-y-5">
              <div>
                <h2 className="text-base font-semibold text-primary">Cloudinary Image Storage</h2>
                <p className="text-xs text-muted">
                  All image uploads (Products, Categories, Flash Sales, Blog, Logos, Avatars) use signed server-side uploads to Cloudinary.
                </p>
              </div>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <Input
                  label="Cloud Name"
                  value={settings.cloudinary.cloudName}
                  onChange={(e) =>
                    setSettings({
                      ...settings,
                      cloudinary: { ...settings.cloudinary, cloudName: e.target.value },
                    })
                  }
                  placeholder="e.g. dxyz123abc"
                />
                <Input
                  label="Default Upload Folder"
                  value={settings.cloudinary.folder}
                  onChange={(e) =>
                    setSettings({
                      ...settings,
                      cloudinary: { ...settings.cloudinary, folder: e.target.value },
                    })
                  }
                  placeholder="voltgear"
                />
                <Input
                  label="API Key"
                  value={settings.cloudinary.apiKey}
                  onChange={(e) =>
                    setSettings({
                      ...settings,
                      cloudinary: { ...settings.cloudinary, apiKey: e.target.value },
                    })
                  }
                  placeholder="123456789012345"
                />
                <Input
                  label="API Secret"
                  type="password"
                  value={settings.cloudinary.apiSecret}
                  onChange={(e) =>
                    setSettings({
                      ...settings,
                      cloudinary: { ...settings.cloudinary, apiSecret: e.target.value },
                    })
                  }
                  placeholder="••••••••••••••••••••"
                />
              </div>
              <div className="flex items-center justify-between border-t border-border pt-4">
                <span className="text-xs text-muted">
                  Falls back to <code className="font-mono">.env</code> variables if left blank.
                </span>
                <Button loading={saving} onClick={() => saveGroup("cloudinary")}>
                  Save Cloudinary Config
                </Button>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Shipping Modal */}
      <Modal
        open={Boolean(shipModal)}
        onClose={() => setShipModal(null)}
        title={shipModal?.id ? "Edit Shipping Zone" : "New Shipping Zone"}
        footer={
          <>
            <Button variant="outline" size="sm" onClick={() => setShipModal(null)}>Cancel</Button>
            <Button size="sm" onClick={saveShipping}>Save</Button>
          </>
        }
      >
        {shipModal && (
          <div className="space-y-3">
            <Input label="Method Name" value={shipModal.name || ""} onChange={(e) => setShipModal({ ...shipModal, name: e.target.value })} />
            <Input label="Zone" value={shipModal.zone || ""} onChange={(e) => setShipModal({ ...shipModal, zone: e.target.value })} />
            <div className="grid grid-cols-2 gap-3">
              <Input label="Base Fee" type="number" value={shipModal.baseFee ?? 0} onChange={(e) => setShipModal({ ...shipModal, baseFee: Number(e.target.value) })} />
              <Input label="Free Threshold" type="number" value={shipModal.freeThreshold ?? ""} onChange={(e) => setShipModal({ ...shipModal, freeThreshold: e.target.value ? Number(e.target.value) : null })} />
            </div>
            <Input label="Estimated Days" value={shipModal.estimatedDays || ""} onChange={(e) => setShipModal({ ...shipModal, estimatedDays: e.target.value })} />
            <Switch checked={shipModal.isActive ?? true} onChange={(v) => setShipModal({ ...shipModal, isActive: v })} label="Active" />
          </div>
        )}
      </Modal>

      {/* Social Link Modal */}
      <Modal
        open={Boolean(socialModal)}
        onClose={() => setSocialModal(null)}
        title="Social Link"
        footer={
          <>
            <Button variant="outline" size="sm" onClick={() => setSocialModal(null)}>Cancel</Button>
            <Button size="sm" onClick={saveSocial}>Save</Button>
          </>
        }
      >
        {socialModal && (
          <div className="space-y-3">
            <Input label="Platform" value={socialModal.platform || ""} onChange={(e) => setSocialModal({ ...socialModal, platform: e.target.value })} />
            <Input label="URL" value={socialModal.url || ""} onChange={(e) => setSocialModal({ ...socialModal, url: e.target.value })} />
            <Input label="Sort Order" type="number" value={socialModal.sortOrder ?? 0} onChange={(e) => setSocialModal({ ...socialModal, sortOrder: Number(e.target.value) })} />
          </div>
        )}
      </Modal>

      {/* Role RBAC Matrix Modal */}
      <Modal
        open={Boolean(roleModal)}
        onClose={() => setRoleModal(null)}
        title={roleModal?.id ? `Edit Role: ${roleModal.name}` : "Create Custom Role"}
        size="xl"
        footer={
          <>
            <Button variant="outline" size="sm" onClick={() => setRoleModal(null)}>Cancel</Button>
            <Button size="sm" onClick={saveRole}>Save Role Matrix</Button>
          </>
        }
      >
        {roleModal && (
          <div className="space-y-4">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <Input label="Role Name" value={roleModal.name} onChange={(e) => setRoleModal({ ...roleModal, name: e.target.value })} />
              <Input label="Description" value={roleModal.description} onChange={(e) => setRoleModal({ ...roleModal, description: e.target.value })} />
            </div>
            <div className="overflow-x-auto rounded-md border border-border">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-border bg-subtle/60 text-[10px] uppercase text-muted">
                    <th className="px-3 py-2">Module</th>
                    <th className="px-3 py-2 text-center">Read</th>
                    <th className="px-3 py-2 text-center">Create</th>
                    <th className="px-3 py-2 text-center">Update</th>
                    <th className="px-3 py-2 text-center">Delete</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {roleModal.permissions.map((perm, idx) => (
                    <tr key={perm.module}>
                      <td className="px-3 py-2 font-medium text-primary">
                        {RBAC_MODULES.find((m) => m.key === perm.module)?.label || perm.module}
                      </td>
                      {(["canRead", "canCreate", "canUpdate", "canDelete"] as const).map((field) => (
                        <td key={field} className="px-3 py-2 text-center">
                          <input
                            type="checkbox"
                            checked={perm[field]}
                            onChange={(e) =>
                              setRoleModal({
                                ...roleModal,
                                permissions: roleModal.permissions.map((p, i) =>
                                  i === idx ? { ...p, [field]: e.target.checked } : p
                                ),
                              })
                            }
                            className="h-3.5 w-3.5 accent-accent"
                          />
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </Modal>

      {/* Notification Template Modal */}
      <Modal
        open={Boolean(tplModal)}
        onClose={() => setTplModal(null)}
        title="Notification Template"
        footer={
          <>
            <Button variant="outline" size="sm" onClick={() => setTplModal(null)}>Cancel</Button>
            <Button size="sm" onClick={saveTemplate}>Save Template</Button>
          </>
        }
      >
        {tplModal && (
          <div className="space-y-3">
            <Input label="Template Name" value={tplModal.name || ""} onChange={(e) => setTplModal({ ...tplModal, name: e.target.value })} />
            <Input label="Template Key" value={tplModal.key || ""} onChange={(e) => setTplModal({ ...tplModal, key: e.target.value })} disabled={Boolean(tplModal.id)} />
            {tplModal.channel === "EMAIL" && (
              <Input label="Email Subject" value={tplModal.subject || ""} onChange={(e) => setTplModal({ ...tplModal, subject: e.target.value })} />
            )}
            <Textarea
              label="Body (Variables: {{orderNumber}}, {{customerName}}, {{grandTotal}}, {{status}}, {{trackingCode}})"
              value={tplModal.body || ""}
              onChange={(e) => setTplModal({ ...tplModal, body: e.target.value })}
              rows={4}
            />
          </div>
        )}
      </Modal>
    </CrudPageShell>
  );
}
