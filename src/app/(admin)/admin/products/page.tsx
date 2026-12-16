"use client";

import React, { useCallback, useEffect, useState } from "react";
import { Plus, Pencil, Trash2, PackagePlus, Layers } from "lucide-react";
import { CrudPageShell } from "@/components/shared/CrudPageShell";
import { CurrencyDisplay } from "@/components/shared/CurrencyDisplay";
import { VariantMatrixEditor, VariantDraft } from "@/components/shared/VariantMatrixEditor";
import { StockAdjustModal, StockAdjustTarget } from "@/components/shared/StockAdjustModal";
import {
  DataTable,
  ColumnDef,
  Button,
  Badge,
  Modal,
  Input,
  Select,
  Textarea,
  Switch,
  Tabs,
  FileUpload,
  ConfirmDialog,
  useToast,
} from "@/components/ui";
import { formatDateTime } from "@/lib/utils";

interface ProductRecord {
  id: string;
  title: string;
  slug: string;
  brandId: string | null;
  categoryId: string;
  shortDescription: string | null;
  description: string;
  specs: Array<{ key: string; value: string }>;
  warrantyPeriod: string;
  warrantyPolicy: string | null;
  basePrice: number;
  compareAtPrice: number | null;
  costPrice: number;
  taxRate: number;
  images: string[];
  featured: boolean;
  isActive: boolean;
  tags: string[];
  metaTitle?: string | null;
  metaDescription?: string | null;
  ogImage?: string | null;
  brand: { id: string; name: string } | null;
  category: { id: string; name: string };
  variants: Array<{
    id: string;
    name: string;
    color: string | null;
    connectorType: string | null;
    capacity: string | null;
    sku: string;
    barcode: string | null;
    price: number;
    compareAtPrice: number | null;
    costPrice: number;
    image: string | null;
    stock: number;
    lowStockThreshold: number;
  }>;
}

interface StockLedgerRecord {
  id: string;
  type: string;
  quantityChange: number;
  previousStock: number;
  newStock: number;
  reason: string;
  referenceId: string | null;
  actorName: string;
  createdAt: string;
  product: { title: string };
  variant: { name: string; sku: string };
}

export default function AdminProductsPage() {
  const { toast } = useToast();
  const [activeTab, setActiveTab] = useState("catalog");
  const [products, setProducts] = useState<ProductRecord[]>([]);
  const [categories, setCategories] = useState<Array<{ id: string; name: string }>>([]);
  const [brands, setBrands] = useState<Array<{ id: string; name: string }>>([]);
  const [ledger, setLedger] = useState<StockLedgerRecord[]>([]);
  const [loading, setLoading] = useState(true);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<ProductRecord | null>(null);
  const [stockTarget, setStockTarget] = useState<StockAdjustTarget | null>(null);

  // Form state
  const [title, setTitle] = useState("");
  const [slug, setSlug] = useState("");
  const [brandId, setBrandId] = useState("");
  const [categoryId, setCategoryId] = useState("");
  const [shortDescription, setShortDescription] = useState("");
  const [description, setDescription] = useState("");
  const [warrantyPeriod, setWarrantyPeriod] = useState("6 Months Replacement Warranty");
  const [warrantyPolicy, setWarrantyPolicy] = useState("");
  const [basePrice, setBasePrice] = useState(0);
  const [compareAtPrice, setCompareAtPrice] = useState<string>("");
  const [costPrice, setCostPrice] = useState(0);
  const [taxRate, setTaxRate] = useState(0);
  const [primaryImage, setPrimaryImage] = useState("");
  const [metaTitle, setMetaTitle] = useState("");
  const [metaDescription, setMetaDescription] = useState("");
  const [ogImage, setOgImage] = useState("");
  const [featured, setFeatured] = useState(false);
  const [isActive, setIsActive] = useState(true);
  const [specs, setSpecs] = useState<Array<{ key: string; value: string }>>([
    { key: "Output Wattage", value: "" },
    { key: "Port Type", value: "" },
  ]);
  const [variants, setVariants] = useState<VariantDraft[]>([]);

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const [pRes, sRes] = await Promise.all([
        fetch("/api/admin/products", { cache: "no-store" }),
        fetch("/api/admin/stock", { cache: "no-store" }),
      ]);
      if (pRes.ok) {
        const d = await pRes.json();
        setProducts(d.products || []);
        setCategories(d.categories || []);
        setBrands(d.brands || []);
      }
      if (sRes.ok) {
        const d = await sRes.json();
        setLedger(d.entries || []);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadAll();
  }, [loadAll]);

  const openCreate = () => {
    setEditingId(null);
    setTitle("");
    setSlug("");
    setBrandId(brands[0]?.id || "");
    setCategoryId(categories[0]?.id || "");
    setShortDescription("");
    setDescription("");
    setWarrantyPeriod("6 Months Replacement Warranty");
    setWarrantyPolicy("");
    setBasePrice(1500);
    setCompareAtPrice("");
    setCostPrice(1000);
    setTaxRate(0);
    setPrimaryImage("");
    setMetaTitle("");
    setMetaDescription("");
    setOgImage("");
    setFeatured(false);
    setIsActive(true);
    setSpecs([
      { key: "Output Wattage", value: "65W Max" },
      { key: "Port Type", value: "USB-C PD 3.0" },
    ]);
    setVariants([
      {
        name: "Black / USB-C / Standard",
        color: "Black",
        connectorType: "USB-C",
        capacity: "Standard",
        sku: `VG-${Date.now().toString().slice(-6)}`,
        barcode: "",
        price: 1500,
        compareAtPrice: "",
        costPrice: 1000,
        stock: 15,
        lowStockThreshold: 5,
        image: "",
      },
    ]);
    setModalOpen(true);
  };

  const openEdit = (p: ProductRecord) => {
    setEditingId(p.id);
    setTitle(p.title);
    setSlug(p.slug);
    setBrandId(p.brandId || "");
    setCategoryId(p.categoryId);
    setShortDescription(p.shortDescription || "");
    setDescription(p.description);
    setWarrantyPeriod(p.warrantyPeriod);
    setWarrantyPolicy(p.warrantyPolicy || "");
    setBasePrice(p.basePrice);
    setCompareAtPrice(p.compareAtPrice !== null ? String(p.compareAtPrice) : "");
    setCostPrice(p.costPrice);
    setTaxRate(p.taxRate);
    setPrimaryImage(p.images[0] || "");
    setMetaTitle(p.metaTitle || "");
    setMetaDescription(p.metaDescription || "");
    setOgImage(p.ogImage || "");
    setFeatured(p.featured);
    setIsActive(p.isActive);
    setSpecs(Array.isArray(p.specs) && p.specs.length ? p.specs : [{ key: "", value: "" }]);
    setVariants(
      p.variants.map((v) => ({
        id: v.id,
        name: v.name,
        color: v.color || "",
        connectorType: v.connectorType || "",
        capacity: v.capacity || "",
        sku: v.sku,
        barcode: v.barcode || "",
        price: v.price,
        compareAtPrice: v.compareAtPrice ?? "",
        costPrice: v.costPrice,
        stock: v.stock,
        lowStockThreshold: v.lowStockThreshold,
        image: v.image || "",
      }))
    );
    setModalOpen(true);
  };

  const handleSave = async () => {
    if (!title.trim() || !categoryId) {
      toast({ type: "error", title: "Validation error", description: "Title and category are required." });
      return;
    }
    setSaving(true);
    try {
      const payload = {
        title,
        slug: slug || undefined,
        brandId: brandId || null,
        categoryId,
        shortDescription: shortDescription || null,
        description: description || shortDescription || title,
        specs: specs.filter((s) => s.key.trim() && s.value.trim()),
        warrantyPeriod,
        warrantyPolicy: warrantyPolicy || null,
        basePrice: Number(basePrice),
        compareAtPrice: compareAtPrice ? Number(compareAtPrice) : null,
        costPrice: Number(costPrice),
        taxRate: Number(taxRate),
        images: primaryImage ? [primaryImage] : [],
        metaTitle: metaTitle.trim() || null,
        metaDescription: metaDescription.trim() || null,
        ogImage: ogImage.trim() || null,
        featured,
        isActive,
        variants: variants.map((v) => ({
          id: v.id,
          name: v.name,
          color: v.color || null,
          connectorType: v.connectorType || null,
          capacity: v.capacity || null,
          sku: v.sku,
          barcode: v.barcode || null,
          price: Number(v.price),
          compareAtPrice: v.compareAtPrice === "" ? null : Number(v.compareAtPrice),
          costPrice: Number(v.costPrice),
          stock: Number(v.stock),
          lowStockThreshold: Number(v.lowStockThreshold),
          image: v.image || primaryImage || null,
        })),
      };

      const url = editingId ? `/api/admin/products/${editingId}` : "/api/admin/products";
      const res = await fetch(url, {
        method: editingId ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Save failed");

      toast({ type: "success", title: editingId ? "Product updated" : "Product created" });
      setModalOpen(false);
      await loadAll();
    } catch (err) {
      toast({
        type: "error",
        title: "Save failed",
        description: err instanceof Error ? err.message : "Error",
      });
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    const res = await fetch(`/api/admin/products/${deleteTarget.id}`, { method: "DELETE" });
    const data = await res.json();
    if (!res.ok) {
      toast({ type: "error", title: "Cannot delete", description: data.error });
    } else {
      toast({ type: "success", title: "Product deleted" });
      await loadAll();
    }
    setDeleteTarget(null);
  };

  const productColumns: ColumnDef<ProductRecord>[] = [
    {
      key: "title",
      header: "Product",
      sortable: true,
      cell: (row) => (
        <div className="flex items-center gap-3">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={row.images[0] || `/api/placeholder?title=${encodeURIComponent(row.title)}`}
            alt={row.title}
            className="h-10 w-12 rounded-sm border border-border object-cover bg-subtle shrink-0"
          />
          <div className="min-w-0">
            <div className="truncate font-medium text-primary max-w-[260px]">{row.title}</div>
            <div className="text-[11px] text-muted">
              {row.brand?.name || "Unbranded"} • {row.category.name}
            </div>
          </div>
        </div>
      ),
    },
    {
      key: "basePrice",
      header: "Price",
      sortable: true,
      sortValue: (row) => row.basePrice,
      cell: (row) => (
        <div>
          <div className="font-semibold text-primary">
            <CurrencyDisplay amount={row.basePrice} />
          </div>
          {row.compareAtPrice && (
            <div className="text-[11px]">
              <CurrencyDisplay amount={row.compareAtPrice} strikethrough />
            </div>
          )}
        </div>
      ),
    },
    {
      key: "variants",
      header: "Variants & Stock",
      cell: (row) => (
        <div className="space-y-1">
          {row.variants.map((v) => {
            const low = v.stock <= v.lowStockThreshold;
            return (
              <div key={v.id} className="flex items-center justify-between gap-2 text-xs">
                <span className="font-mono text-[11px] text-secondary">{v.sku}</span>
                <div className="flex items-center gap-1.5">
                  <Badge variant={v.stock === 0 ? "danger" : low ? "warning" : "success"}>
                    {v.stock}
                  </Badge>
                  <button
                    type="button"
                    onClick={() =>
                      setStockTarget({
                        variantId: v.id,
                        productTitle: row.title,
                        variantName: v.name,
                        sku: v.sku,
                        currentStock: v.stock,
                      })
                    }
                    className="rounded-sm border border-border px-1.5 py-0.5 text-[10px] text-secondary hover:bg-subtle hover:text-primary"
                    title="Adjust stock"
                  >
                    +/-
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      ),
    },
    {
      key: "isActive",
      header: "Status",
      cell: (row) => (
        <div className="flex flex-col gap-1">
          <Badge variant={row.isActive ? "success" : "neutral"}>
            {row.isActive ? "Active" : "Draft"}
          </Badge>
          {row.featured && <Badge variant="info">Featured</Badge>}
        </div>
      ),
    },
    {
      key: "actions",
      header: "Actions",
      className: "text-right",
      cell: (row) => (
        <div className="inline-flex items-center gap-1">
          <Button variant="ghost" size="icon" onClick={() => openEdit(row)} title="Edit product">
            <Pencil className="h-4 w-4" />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            onClick={() => setDeleteTarget(row)}
            title="Delete product"
          >
            <Trash2 className="h-4 w-4 text-status-danger" />
          </Button>
        </div>
      ),
    },
  ];

  const ledgerColumns: ColumnDef<StockLedgerRecord>[] = [
    {
      key: "createdAt",
      header: "Timestamp",
      sortable: true,
      cell: (row) => <span className="text-xs text-muted">{formatDateTime(row.createdAt)}</span>,
    },
    {
      key: "sku",
      header: "Product / SKU",
      cell: (row) => (
        <div>
          <div className="text-xs font-medium text-primary">{row.product.title}</div>
          <div className="font-mono text-[11px] text-muted">
            {row.variant.sku} • {row.variant.name}
          </div>
        </div>
      ),
    },
    {
      key: "type",
      header: "Movement",
      cell: (row) => (
        <Badge
          variant={
            row.type === "STOCK_IN" || row.type === "RETURN"
              ? "success"
              : row.type === "STOCK_OUT"
                ? "warning"
                : "info"
          }
        >
          {row.type}
        </Badge>
      ),
    },
    {
      key: "quantityChange",
      header: "Delta",
      cell: (row) => (
        <span
          className={`font-mono text-xs font-semibold tabular-nums ${
            row.quantityChange > 0 ? "text-status-success" : "text-status-danger"
          }`}
        >
          {row.quantityChange > 0 ? `+${row.quantityChange}` : row.quantityChange} ({row.previousStock} → {row.newStock})
        </span>
      ),
    },
    {
      key: "reason",
      header: "Reason / Actor",
      cell: (row) => (
        <div>
          <div className="text-xs text-primary">{row.reason}</div>
          <div className="text-[11px] text-muted">By {row.actorName}</div>
        </div>
      ),
    },
  ];

  return (
    <CrudPageShell
      title="Products & Inventory"
      description="Manage hardware catalog, variant-level SKU stock, warranty policies, and stock movement ledger."
      breadcrumbs={[{ label: "Admin", href: "/admin" }, { label: "Products & Stock" }]}
      actions={
        <Button size="sm" onClick={openCreate}>
          <Plus className="h-4 w-4" />
          Add Product
        </Button>
      }
    >
      <Tabs
        activeTab={activeTab}
        onChange={setActiveTab}
        tabs={[
          { id: "catalog", label: "Products Catalog", count: products.length, icon: <Layers className="h-3.5 w-3.5" /> },
          { id: "ledger", label: "Stock Ledger", count: ledger.length, icon: <PackagePlus className="h-3.5 w-3.5" /> },
        ]}
      />

      {activeTab === "catalog" ? (
        <DataTable
          data={products}
          columns={productColumns}
          loading={loading}
          searchPlaceholder="Search products, brands, SKUs..."
        />
      ) : (
        <DataTable
          data={ledger}
          columns={ledgerColumns}
          loading={loading}
          searchPlaceholder="Search ledger by SKU, reason, actor..."
        />
      )}

      {/* Product Create/Edit Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingId ? "Edit Product" : "New Mobile Accessory / Gadget"}
        size="2xl"
        footer={
          <>
            <Button variant="outline" size="sm" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button size="sm" loading={saving} onClick={handleSave}>
              {editingId ? "Save Changes" : "Create Product"}
            </Button>
          </>
        }
      >
        <div className="space-y-5">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <Input label="Product Title" value={title} onChange={(e) => setTitle(e.target.value)} required />
            <Input label="Slug (Auto if blank)" value={slug} onChange={(e) => setSlug(e.target.value)} />
            <Select
              label="Category"
              value={categoryId}
              onChange={(e) => setCategoryId(e.target.value)}
              options={categories.map((c) => ({ value: c.id, label: c.name }))}
            />
            <Select
              label="Brand"
              value={brandId}
              onChange={(e) => setBrandId(e.target.value)}
              options={[{ value: "", label: "Select Brand" }, ...brands.map((b) => ({ value: b.id, label: b.name }))]}
            />
          </div>

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <Input label="Base Price" type="number" value={basePrice} onChange={(e) => setBasePrice(Number(e.target.value))} />
            <Input label="Compare-At Price" type="number" value={compareAtPrice} onChange={(e) => setCompareAtPrice(e.target.value)} />
            <Input label="Cost Price" type="number" value={costPrice} onChange={(e) => setCostPrice(Number(e.target.value))} />
            <Input label="Tax / VAT (%)" type="number" value={taxRate} onChange={(e) => setTaxRate(Number(e.target.value))} />
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <Input label="Warranty Period" value={warrantyPeriod} onChange={(e) => setWarrantyPeriod(e.target.value)} />
            <Input label="Warranty Policy Summary" value={warrantyPolicy} onChange={(e) => setWarrantyPolicy(e.target.value)} />
          </div>

          <FileUpload
            label="Primary Product Image"
            value={primaryImage}
            onChange={setPrimaryImage}
            preset="product"
            folder="voltgear/products"
          />

          <Input
            label="Short Description"
            value={shortDescription}
            onChange={(e) => setShortDescription(e.target.value)}
          />
          <Textarea
            label="Full Description"
            rows={3}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
          />

          {/* Technical Specs Editor */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-wider text-secondary">
                Technical Specifications
              </span>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setSpecs((s) => [...s, { key: "", value: "" }])}
              >
                <Plus className="h-3.5 w-3.5" /> Add Spec
              </Button>
            </div>
            <div className="space-y-2">
              {specs.map((sp, idx) => (
                <div key={idx} className="grid grid-cols-12 gap-2">
                  <input
                    value={sp.key}
                    onChange={(e) =>
                      setSpecs((prev) => prev.map((x, i) => (i === idx ? { ...x, key: e.target.value } : x)))
                    }
                    placeholder="Spec name (e.g. Output Wattage)"
                    className="col-span-5 h-8 rounded-md border border-border-strong bg-surface px-2.5 text-xs"
                  />
                  <input
                    value={sp.value}
                    onChange={(e) =>
                      setSpecs((prev) => prev.map((x, i) => (i === idx ? { ...x, value: e.target.value } : x)))
                    }
                    placeholder="Value (e.g. 65W PD 3.0 / PPS)"
                    className="col-span-6 h-8 rounded-md border border-border-strong bg-surface px-2.5 text-xs"
                  />
                  <button
                    type="button"
                    onClick={() => setSpecs((prev) => prev.filter((_, i) => i !== idx))}
                    className="col-span-1 inline-flex h-8 items-center justify-center rounded-md border border-border text-status-danger"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))}
            </div>
          </div>

          <VariantMatrixEditor
            variants={variants}
            onChange={setVariants}
            defaultPrice={basePrice}
            defaultCost={costPrice}
          />

          <div className="rounded-md border border-border bg-subtle/30 p-3.5 space-y-3">
            <div className="text-xs font-semibold uppercase tracking-wider text-secondary">
              Search Engine &amp; Social Metadata (Optional)
            </div>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <Input
                label="Meta Title"
                value={metaTitle}
                onChange={(e) => setMetaTitle(e.target.value)}
                placeholder="Defaults to Product Title"
              />
              <Input
                label="Open Graph Image URL"
                value={ogImage}
                onChange={(e) => setOgImage(e.target.value)}
                placeholder="Defaults to Primary Product Image"
              />
            </div>
            <Textarea
              label="Meta Description"
              rows={2}
              value={metaDescription}
              onChange={(e) => setMetaDescription(e.target.value)}
              placeholder="Defaults to short description / product summary (max 160 chars)"
            />
          </div>

          <div className="flex flex-wrap gap-6 border-t border-border pt-3">
            <Switch checked={isActive} onChange={setIsActive} label="Active in Storefront" />
            <Switch checked={featured} onChange={setFeatured} label="Featured on Homepage" />
          </div>
        </div>
      </Modal>

      <StockAdjustModal
        target={stockTarget}
        onClose={() => setStockTarget(null)}
        onSuccess={loadAll}
      />

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        title="Delete Product"
        description={`Delete "${deleteTarget?.title}"? Products referenced by existing orders cannot be deleted.`}
        confirmLabel="Delete"
        destructive
      />
    </CrudPageShell>
  );
}
