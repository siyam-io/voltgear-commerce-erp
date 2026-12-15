"use client";

import React, { useCallback, useEffect, useState } from "react";
import { Plus, Pencil, Trash2 } from "lucide-react";
import { CrudPageShell } from "@/components/shared/CrudPageShell";
import { CurrencyDisplay } from "@/components/shared/CurrencyDisplay";
import {
  DataTable,
  ColumnDef,
  Button,
  Badge,
  Modal,
  Input,
  Textarea,
  Switch,
  FileUpload,
  ConfirmDialog,
  useToast,
} from "@/components/ui";
import { formatDateTime } from "@/lib/utils";

interface FlashSaleRecord {
  id: string;
  title: string;
  slug: string;
  description: string | null;
  bannerImage: string | null;
  startAt: string;
  endAt: string;
  isActive: boolean;
  items: Array<{
    id: string;
    productId: string;
    flashPrice: number;
    stockCap: number;
    soldCount: number;
    product: { id: string; title: string; basePrice: number };
  }>;
}

export default function AdminFlashSalesPage() {
  const { toast } = useToast();
  const [sales, setSales] = useState<FlashSaleRecord[]>([]);
  const [products, setProducts] = useState<Array<{ id: string; title: string; basePrice: number }>>([]);
  const [loading, setLoading] = useState(true);

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<FlashSaleRecord | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<FlashSaleRecord | null>(null);
  const [saving, setSaving] = useState(false);

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [bannerImage, setBannerImage] = useState("");
  const [startAt, setStartAt] = useState("");
  const [endAt, setEndAt] = useState("");
  const [isActive, setIsActive] = useState(true);
  const [items, setItems] = useState<Array<{ productId: string; flashPrice: number; stockCap: number }>>([]);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/flash-sales", { cache: "no-store" });
      if (res.ok) {
        const d = await res.json();
        setSales(d.flashSales || []);
        setProducts(d.products || []);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const toLocalInput = (iso: string) => new Date(iso).toISOString().slice(0, 16);

  const openCreate = () => {
    setEditing(null);
    setTitle("");
    setDescription("");
    setBannerImage("");
    setStartAt(new Date().toISOString().slice(0, 16));
    setEndAt(new Date(Date.now() + 7 * 86400000).toISOString().slice(0, 16));
    setIsActive(true);
    setItems(
      products[0]
        ? [{ productId: products[0].id, flashPrice: Math.round(products[0].basePrice * 0.85), stockCap: 20 }]
        : []
    );
    setModalOpen(true);
  };

  const openEdit = (sale: FlashSaleRecord) => {
    setEditing(sale);
    setTitle(sale.title);
    setDescription(sale.description || "");
    setBannerImage(sale.bannerImage || "");
    setStartAt(toLocalInput(sale.startAt));
    setEndAt(toLocalInput(sale.endAt));
    setIsActive(sale.isActive);
    setItems(
      sale.items.map((it) => ({
        productId: it.productId,
        flashPrice: it.flashPrice,
        stockCap: it.stockCap,
      }))
    );
    setModalOpen(true);
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      const url = editing ? `/api/admin/flash-sales/${editing.id}` : "/api/admin/flash-sales";
      const res = await fetch(url, {
        method: editing ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title,
          description: description || null,
          bannerImage: bannerImage || null,
          startAt: new Date(startAt).toISOString(),
          endAt: new Date(endAt).toISOString(),
          isActive,
          items,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Save failed");
      toast({ type: "success", title: editing ? "Flash sale updated" : "Flash sale created" });
      setModalOpen(false);
      await load();
    } catch (err) {
      toast({ type: "error", title: "Save failed", description: err instanceof Error ? err.message : "Error" });
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    await fetch(`/api/admin/flash-sales/${deleteTarget.id}`, { method: "DELETE" });
    toast({ type: "success", title: "Flash sale deleted" });
    setDeleteTarget(null);
    await load();
  };

  const columns: ColumnDef<FlashSaleRecord>[] = [
    {
      key: "title",
      header: "Campaign",
      sortable: true,
      cell: (row) => (
        <div>
          <div className="font-medium text-primary">{row.title}</div>
          <div className="text-[11px] text-muted">{row.items.length} products assigned</div>
        </div>
      ),
    },
    {
      key: "window",
      header: "Active Window",
      cell: (row) => (
        <div className="text-xs text-secondary">
          <div>{formatDateTime(row.startAt)}</div>
          <div className="text-muted">to {formatDateTime(row.endAt)}</div>
        </div>
      ),
    },
    {
      key: "items",
      header: "Deals Preview",
      cell: (row) => (
        <div className="space-y-0.5 text-xs">
          {row.items.slice(0, 2).map((it) => (
            <div key={it.id} className="flex items-center gap-2">
              <span className="truncate max-w-[180px] text-secondary">{it.product.title}</span>
              <span className="font-semibold text-primary">
                <CurrencyDisplay amount={it.flashPrice} />
              </span>
              <span className="font-mono text-[10px] text-muted">
                ({it.soldCount}/{it.stockCap})
              </span>
            </div>
          ))}
        </div>
      ),
    },
    {
      key: "isActive",
      header: "Status",
      cell: (row) => (
        <Badge variant={row.isActive ? "success" : "neutral"}>
          {row.isActive ? "Active" : "Inactive"}
        </Badge>
      ),
    },
    {
      key: "actions",
      header: "Actions",
      className: "text-right",
      cell: (row) => (
        <div className="inline-flex gap-1">
          <Button variant="ghost" size="icon" onClick={() => openEdit(row)}>
            <Pencil className="h-4 w-4" />
          </Button>
          <Button variant="ghost" size="icon" onClick={() => setDeleteTarget(row)}>
            <Trash2 className="h-4 w-4 text-status-danger" />
          </Button>
        </div>
      ),
    },
  ];

  return (
    <CrudPageShell
      title="Flash Sales"
      description="Schedule timed promotional drops with custom flash pricing and stock caps."
      breadcrumbs={[{ label: "Admin", href: "/admin" }, { label: "Flash Sales" }]}
      actions={
        <Button size="sm" onClick={openCreate}>
          <Plus className="h-4 w-4" />
          New Campaign
        </Button>
      }
    >
      <DataTable data={sales} columns={columns} loading={loading} />

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? "Edit Flash Sale" : "New Flash Sale Campaign"}
        size="xl"
        footer={
          <>
            <Button variant="outline" size="sm" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button size="sm" loading={saving} onClick={handleSave}>
              Save Campaign
            </Button>
          </>
        }
      >
        <div className="space-y-4">
          <Input label="Campaign Title" value={title} onChange={(e) => setTitle(e.target.value)} required />
          <Textarea label="Description" value={description} onChange={(e) => setDescription(e.target.value)} rows={2} />
          <FileUpload
            label="Banner Image"
            value={bannerImage}
            onChange={setBannerImage}
            preset="banner"
            folder="voltgear/flash-sales"
          />
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <Input label="Start Date & Time" type="datetime-local" value={startAt} onChange={(e) => setStartAt(e.target.value)} />
            <Input label="End Date & Time" type="datetime-local" value={endAt} onChange={(e) => setEndAt(e.target.value)} />
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-wider text-secondary">
                Assigned Products & Flash Caps
              </span>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => {
                  const first = products[0];
                  if (!first) return;
                  setItems((prev) => [
                    ...prev,
                    { productId: first.id, flashPrice: Math.round(first.basePrice * 0.85), stockCap: 20 },
                  ]);
                }}
              >
                <Plus className="h-3.5 w-3.5" /> Add Product
              </Button>
            </div>
            {items.map((it, idx) => (
              <div key={idx} className="grid grid-cols-12 gap-2 items-center">
                <select
                  value={it.productId}
                  onChange={(e) =>
                    setItems((prev) =>
                      prev.map((x, i) => (i === idx ? { ...x, productId: e.target.value } : x))
                    )
                  }
                  className="col-span-6 h-8 rounded-md border border-border-strong bg-surface px-2 text-xs"
                >
                  {products.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.title} ({p.basePrice})
                    </option>
                  ))}
                </select>
                <input
                  type="number"
                  value={it.flashPrice}
                  onChange={(e) =>
                    setItems((prev) =>
                      prev.map((x, i) => (i === idx ? { ...x, flashPrice: Number(e.target.value) } : x))
                    )
                  }
                  placeholder="Flash Price"
                  className="col-span-3 h-8 rounded-md border border-border-strong bg-surface px-2 text-xs tabular-nums"
                />
                <input
                  type="number"
                  value={it.stockCap}
                  onChange={(e) =>
                    setItems((prev) =>
                      prev.map((x, i) => (i === idx ? { ...x, stockCap: Number(e.target.value) } : x))
                    )
                  }
                  placeholder="Cap"
                  className="col-span-2 h-8 rounded-md border border-border-strong bg-surface px-2 text-xs tabular-nums"
                />
                <button
                  type="button"
                  onClick={() => setItems((prev) => prev.filter((_, i) => i !== idx))}
                  className="col-span-1 inline-flex h-8 items-center justify-center rounded-md border border-border text-status-danger"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            ))}
          </div>

          <Switch checked={isActive} onChange={setIsActive} label="Campaign Active" />
        </div>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        title="Delete Flash Sale"
        description={`Delete "${deleteTarget?.title}"?`}
        confirmLabel="Delete"
        destructive
      />
    </CrudPageShell>
  );
}
