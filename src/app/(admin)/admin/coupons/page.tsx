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
  Select,
  Switch,
  ConfirmDialog,
  useToast,
} from "@/components/ui";
import { formatDate } from "@/lib/utils";

interface CouponRecord {
  id: string;
  code: string;
  description: string | null;
  type: "PERCENTAGE" | "FIXED";
  value: number;
  minSpend: number;
  maxDiscount: number | null;
  usageLimit: number | null;
  perUserLimit: number | null;
  usedCount: number;
  startAt: string | null;
  endAt: string | null;
  isActive: boolean;
}

export default function AdminCouponsPage() {
  const { toast } = useToast();
  const [coupons, setCoupons] = useState<CouponRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<CouponRecord | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<CouponRecord | null>(null);
  const [saving, setSaving] = useState(false);

  const [code, setCode] = useState("");
  const [description, setDescription] = useState("");
  const [type, setType] = useState<"PERCENTAGE" | "FIXED">("PERCENTAGE");
  const [value, setValue] = useState(10);
  const [minSpend, setMinSpend] = useState(0);
  const [maxDiscount, setMaxDiscount] = useState("");
  const [usageLimit, setUsageLimit] = useState("");
  const [perUserLimit, setPerUserLimit] = useState("");
  const [endAt, setEndAt] = useState("");
  const [isActive, setIsActive] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/coupons", { cache: "no-store" });
      if (res.ok) {
        const d = await res.json();
        setCoupons(d.coupons || []);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const openCreate = () => {
    setEditing(null);
    setCode("");
    setDescription("");
    setType("PERCENTAGE");
    setValue(10);
    setMinSpend(1000);
    setMaxDiscount("500");
    setUsageLimit("200");
    setPerUserLimit("2");
    setEndAt("");
    setIsActive(true);
    setModalOpen(true);
  };

  const openEdit = (c: CouponRecord) => {
    setEditing(c);
    setCode(c.code);
    setDescription(c.description || "");
    setType(c.type);
    setValue(c.value);
    setMinSpend(c.minSpend);
    setMaxDiscount(c.maxDiscount !== null ? String(c.maxDiscount) : "");
    setUsageLimit(c.usageLimit !== null ? String(c.usageLimit) : "");
    setPerUserLimit(c.perUserLimit !== null ? String(c.perUserLimit) : "");
    setEndAt(c.endAt ? c.endAt.slice(0, 10) : "");
    setIsActive(c.isActive);
    setModalOpen(true);
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      const url = editing ? `/api/admin/coupons/${editing.id}` : "/api/admin/coupons";
      const res = await fetch(url, {
        method: editing ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          code,
          description: description || null,
          type,
          value: Number(value),
          minSpend: Number(minSpend),
          maxDiscount: maxDiscount ? Number(maxDiscount) : null,
          usageLimit: usageLimit ? Number(usageLimit) : null,
          perUserLimit: perUserLimit ? Number(perUserLimit) : null,
          endAt: endAt ? new Date(endAt).toISOString() : null,
          isActive,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Save failed");
      toast({ type: "success", title: editing ? "Coupon updated" : "Coupon created" });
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
    await fetch(`/api/admin/coupons/${deleteTarget.id}`, { method: "DELETE" });
    toast({ type: "success", title: "Coupon deleted" });
    setDeleteTarget(null);
    await load();
  };

  const columns: ColumnDef<CouponRecord>[] = [
    {
      key: "code",
      header: "Code",
      sortable: true,
      cell: (row) => (
        <div>
          <span className="font-mono text-xs font-bold text-primary">{row.code}</span>
          {row.description && <div className="text-[11px] text-muted">{row.description}</div>}
        </div>
      ),
    },
    {
      key: "value",
      header: "Discount",
      cell: (row) => (
        <span className="font-semibold text-primary tabular-nums">
          {row.type === "PERCENTAGE" ? `${row.value}%` : <CurrencyDisplay amount={row.value} />}
        </span>
      ),
    },
    {
      key: "minSpend",
      header: "Min Spend / Cap",
      cell: (row) => (
        <div className="text-xs text-secondary">
          Min: <CurrencyDisplay amount={row.minSpend} />
          {row.maxDiscount !== null && (
            <span className="block text-[11px] text-muted">
              Max cap: <CurrencyDisplay amount={row.maxDiscount} />
            </span>
          )}
        </div>
      ),
    },
    {
      key: "usedCount",
      header: "Usage",
      cell: (row) => (
        <span className="font-mono text-xs tabular-nums">
          {row.usedCount} / {row.usageLimit ?? "∞"}
        </span>
      ),
    },
    {
      key: "endAt",
      header: "Expires",
      cell: (row) => <span className="text-xs text-muted">{formatDate(row.endAt)}</span>,
    },
    {
      key: "isActive",
      header: "Status",
      cell: (row) => (
        <Badge variant={row.isActive ? "success" : "neutral"}>
          {row.isActive ? "Active" : "Disabled"}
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
      title="Coupons & Vouchers"
      description="Create percentage or fixed promotional codes usable across Storefront and POS."
      breadcrumbs={[{ label: "Admin", href: "/admin" }, { label: "Coupons" }]}
      actions={
        <Button size="sm" onClick={openCreate}>
          <Plus className="h-4 w-4" />
          New Coupon
        </Button>
      }
    >
      <DataTable data={coupons} columns={columns} loading={loading} />

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? "Edit Coupon" : "Create Coupon"}
        size="md"
        footer={
          <>
            <Button variant="outline" size="sm" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button size="sm" loading={saving} onClick={handleSave}>
              Save Coupon
            </Button>
          </>
        }
      >
        <div className="space-y-3.5">
          <div className="grid grid-cols-2 gap-3">
            <Input
              label="Coupon Code"
              value={code}
              onChange={(e) => setCode(e.target.value.toUpperCase())}
              placeholder="VOLT15"
              required
            />
            <Select
              label="Discount Type"
              value={type}
              onChange={(e) => setType(e.target.value as typeof type)}
              options={[
                { value: "PERCENTAGE", label: "Percentage (%)" },
                { value: "FIXED", label: "Fixed Amount" },
              ]}
            />
          </div>
          <Input label="Description" value={description} onChange={(e) => setDescription(e.target.value)} />
          <div className="grid grid-cols-3 gap-3">
            <Input label="Value" type="number" value={value} onChange={(e) => setValue(Number(e.target.value))} />
            <Input label="Min Spend" type="number" value={minSpend} onChange={(e) => setMinSpend(Number(e.target.value))} />
            <Input label="Max Discount" type="number" value={maxDiscount} onChange={(e) => setMaxDiscount(e.target.value)} />
          </div>
          <div className="grid grid-cols-3 gap-3">
            <Input label="Total Limit" type="number" value={usageLimit} onChange={(e) => setUsageLimit(e.target.value)} />
            <Input label="Per-User Limit" type="number" value={perUserLimit} onChange={(e) => setPerUserLimit(e.target.value)} />
            <Input label="Expiry Date" type="date" value={endAt} onChange={(e) => setEndAt(e.target.value)} />
          </div>
          <Switch checked={isActive} onChange={setIsActive} label="Coupon Active" />
        </div>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        title="Delete Coupon"
        description={`Delete coupon "${deleteTarget?.code}"?`}
        confirmLabel="Delete"
        destructive
      />
    </CrudPageShell>
  );
}
