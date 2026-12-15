"use client";

import React, { useCallback, useEffect, useState } from "react";
import { Eye, Printer, Trash2, Truck } from "lucide-react";
import { CrudPageShell } from "@/components/shared/CrudPageShell";
import { CurrencyDisplay } from "@/components/shared/CurrencyDisplay";
import { useSite } from "@/components/shared/SiteProvider";
import {
  DataTable,
  ColumnDef,
  Badge,
  Button,
  Select,
  Input,
  Modal,
  ConfirmDialog,
  useToast,
} from "@/components/ui";
import { formatDateTime } from "@/lib/utils";

interface OrderRecord {
  id: string;
  orderNumber: string;
  source: string;
  customerName: string;
  customerEmail: string | null;
  customerPhone: string;
  shippingAddress: string;
  shippingCity: string;
  shippingMethodName: string;
  shippingFee: number;
  subtotal: number;
  discountTotal: number;
  taxTotal: number;
  grandTotal: number;
  status: string;
  paymentMethod: string;
  paymentStatus: string;
  courierName: string | null;
  trackingCode: string | null;
  notes: string | null;
  createdAt: string;
  items: Array<{
    id: string;
    productTitle: string;
    variantName: string;
    sku: string;
    unitPrice: number;
    quantity: number;
    lineTotal: number;
  }>;
  statusHistory: Array<{
    id: string;
    fromStatus: string | null;
    toStatus: string;
    note: string | null;
    actorName: string;
    createdAt: string;
  }>;
}

const ORDER_STATUSES = [
  "PENDING",
  "CONFIRMED",
  "PROCESSING",
  "SHIPPED",
  "DELIVERED",
  "CANCELLED",
  "RETURNED",
];

const statusBadgeVariant = (s: string) => {
  if (s === "DELIVERED" || s === "PAID") return "success" as const;
  if (s === "CANCELLED" || s === "RETURNED" || s === "REFUNDED") return "danger" as const;
  if (s === "SHIPPED" || s === "CONFIRMED") return "info" as const;
  return "warning" as const;
};

export default function AdminOrdersPage() {
  const { config, formatPrice } = useSite();
  const { toast } = useToast();

  const [orders, setOrders] = useState<OrderRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [paymentFilter, setPaymentFilter] = useState("ALL");

  const [editing, setEditing] = useState<OrderRecord | null>(null);
  const [editStatus, setEditStatus] = useState("PENDING");
  const [editPaymentStatus, setEditPaymentStatus] = useState("UNPAID");
  const [editCourier, setEditCourier] = useState("");
  const [editTracking, setEditTracking] = useState("");
  const [editNote, setEditNote] = useState("");
  const [editItems, setEditItems] = useState<Array<{ id: string; productTitle: string; sku: string; quantity: number; unitPrice: number }>>([]);
  const [saving, setSaving] = useState(false);

  const [invoiceOrder, setInvoiceOrder] = useState<OrderRecord | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<OrderRecord | null>(null);

  const loadOrders = useCallback(async () => {
    setLoading(true);
    try {
      const qs = new URLSearchParams();
      if (statusFilter !== "ALL") qs.set("status", statusFilter);
      if (paymentFilter !== "ALL") qs.set("paymentStatus", paymentFilter);
      const res = await fetch(`/api/admin/orders?${qs.toString()}`, { cache: "no-store" });
      if (res.ok) {
        const data = await res.json();
        setOrders(data.orders || []);
      }
    } finally {
      setLoading(false);
    }
  }, [statusFilter, paymentFilter]);

  useEffect(() => {
    void loadOrders();
  }, [loadOrders]);

  const openEditor = (ord: OrderRecord) => {
    setEditing(ord);
    setEditStatus(ord.status);
    setEditPaymentStatus(ord.paymentStatus);
    setEditCourier(ord.courierName || "");
    setEditTracking(ord.trackingCode || "");
    setEditNote("");
    setEditItems(
      ord.items.map((i) => ({
        id: i.id,
        productTitle: i.productTitle,
        sku: i.sku,
        quantity: i.quantity,
        unitPrice: i.unitPrice,
      }))
    );
  };

  const handleSave = async () => {
    if (!editing) return;
    setSaving(true);
    try {
      const res = await fetch(`/api/admin/orders/${editing.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          status: editStatus,
          paymentStatus: editPaymentStatus,
          courierName: editCourier || null,
          trackingCode: editTracking || null,
          statusNote: editNote || undefined,
          items: editItems.map((i) => ({ id: i.id, quantity: i.quantity, unitPrice: i.unitPrice })),
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Update failed");
      toast({ type: "success", title: "Order updated", description: editing.orderNumber });
      setEditing(null);
      await loadOrders();
    } catch (err) {
      toast({
        type: "error",
        title: "Update failed",
        description: err instanceof Error ? err.message : "Error",
      });
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    const res = await fetch(`/api/admin/orders/${deleteTarget.id}`, { method: "DELETE" });
    if (res.ok) {
      toast({ type: "success", title: "Order deleted", description: deleteTarget.orderNumber });
      setDeleteTarget(null);
      await loadOrders();
    } else {
      toast({ type: "error", title: "Delete failed" });
    }
  };

  const columns: ColumnDef<OrderRecord>[] = [
    {
      key: "orderNumber",
      header: "Order #",
      sortable: true,
      cell: (row) => (
        <div>
          <div className="font-mono text-xs font-semibold text-primary">{row.orderNumber}</div>
          <div className="text-[11px] text-muted">{formatDateTime(row.createdAt)}</div>
        </div>
      ),
    },
    {
      key: "customerName",
      header: "Customer",
      sortable: true,
      cell: (row) => (
        <div>
          <div className="text-xs font-medium text-primary">{row.customerName}</div>
          <div className="font-mono text-[11px] text-muted">{row.customerPhone}</div>
        </div>
      ),
    },
    {
      key: "source",
      header: "Channel",
      cell: (row) => <Badge variant="neutral">{row.source}</Badge>,
    },
    {
      key: "status",
      header: "Fulfillment",
      sortable: true,
      cell: (row) => (
        <div className="space-y-1">
          <Badge variant={statusBadgeVariant(row.status)}>{row.status}</Badge>
          {row.trackingCode && (
            <div className="flex items-center gap-1 font-mono text-[10px] text-muted">
              <Truck className="h-3 w-3" />
              {row.trackingCode}
            </div>
          )}
        </div>
      ),
    },
    {
      key: "paymentStatus",
      header: "Payment",
      cell: (row) => (
        <div className="space-y-0.5">
          <Badge variant={statusBadgeVariant(row.paymentStatus)}>{row.paymentStatus}</Badge>
          <div className="text-[10px] text-muted">{row.paymentMethod}</div>
        </div>
      ),
    },
    {
      key: "grandTotal",
      header: "Total",
      sortable: true,
      sortValue: (row) => row.grandTotal,
      className: "text-right",
      cell: (row) => (
        <span className="font-semibold text-primary">
          <CurrencyDisplay amount={row.grandTotal} />
        </span>
      ),
    },
    {
      key: "actions",
      header: "Actions",
      className: "text-right",
      cell: (row) => (
        <div className="inline-flex items-center gap-1">
          <Button variant="ghost" size="icon" onClick={() => openEditor(row)} title="Manage Order">
            <Eye className="h-4 w-4" />
          </Button>
          <Button variant="ghost" size="icon" onClick={() => setInvoiceOrder(row)} title="Print Invoice">
            <Printer className="h-4 w-4" />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            onClick={() => setDeleteTarget(row)}
            title="Delete Order"
          >
            <Trash2 className="h-4 w-4 text-status-danger" />
          </Button>
        </div>
      ),
    },
  ];

  return (
    <CrudPageShell
      title="Orders Management"
      description="Manage fulfillment lifecycle, courier tracking, item adjustments, and invoices."
      breadcrumbs={[{ label: "Admin", href: "/admin" }, { label: "Orders" }]}
    >
      <DataTable
        data={orders}
        columns={columns}
        loading={loading}
        searchPlaceholder="Search by order #, phone, customer..."
        toolbarExtra={
          <>
            <Select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="h-8 w-40 text-xs"
              options={[
                { value: "ALL", label: "All Statuses" },
                ...ORDER_STATUSES.map((s) => ({ value: s, label: s })),
              ]}
            />
            <Select
              value={paymentFilter}
              onChange={(e) => setPaymentFilter(e.target.value)}
              className="h-8 w-36 text-xs"
              options={[
                { value: "ALL", label: "All Payments" },
                { value: "UNPAID", label: "UNPAID" },
                { value: "PAID", label: "PAID" },
                { value: "REFUNDED", label: "REFUNDED" },
              ]}
            />
          </>
        }
      />

      {/* Order Manage Modal */}
      <Modal
        open={Boolean(editing)}
        onClose={() => setEditing(null)}
        title={editing ? `Order ${editing.orderNumber}` : ""}
        description={editing ? `${editing.customerName} • ${editing.customerPhone}` : ""}
        size="xl"
        footer={
          <>
            <Button variant="outline" size="sm" onClick={() => setEditing(null)}>
              Cancel
            </Button>
            <Button size="sm" loading={saving} onClick={handleSave}>
              Save Order Changes
            </Button>
          </>
        }
      >
        {editing && (
          <div className="space-y-5">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <Select
                label="Fulfillment Status"
                value={editStatus}
                onChange={(e) => setEditStatus(e.target.value)}
                options={ORDER_STATUSES.map((s) => ({ value: s, label: s }))}
              />
              <Select
                label="Payment Status"
                value={editPaymentStatus}
                onChange={(e) => setEditPaymentStatus(e.target.value)}
                options={[
                  { value: "UNPAID", label: "UNPAID" },
                  { value: "PAID", label: "PAID" },
                  { value: "REFUNDED", label: "REFUNDED" },
                ]}
              />
              <Input
                label="Courier Name"
                value={editCourier}
                onChange={(e) => setEditCourier(e.target.value)}
                placeholder="e.g. Steadfast, Pathao, RedX"
              />
              <Input
                label="Tracking Code"
                value={editTracking}
                onChange={(e) => setEditTracking(e.target.value)}
                placeholder="e.g. SF-BD-88910"
              />
            </div>

            <Input
              label="Status Change Note (Optional)"
              value={editNote}
              onChange={(e) => setEditNote(e.target.value)}
              placeholder="Internal note recorded in status history"
            />

            {/* Editable Order Items */}
            <div className="rounded-md border border-border overflow-hidden">
              <div className="border-b border-border bg-subtle/50 px-3 py-2 text-xs font-semibold text-secondary">
                Order Line Items
              </div>
              <div className="divide-y divide-border">
                {editItems.map((it, idx) => (
                  <div key={it.id} className="flex items-center justify-between gap-3 px-3 py-2 text-xs">
                    <div className="min-w-0 flex-1">
                      <div className="truncate font-medium text-primary">{it.productTitle}</div>
                      <div className="font-mono text-[11px] text-muted">{it.sku}</div>
                    </div>
                    <div className="flex items-center gap-2">
                      <input
                        type="number"
                        min={1}
                        value={it.quantity}
                        onChange={(e) =>
                          setEditItems((prev) =>
                            prev.map((x, i) =>
                              i === idx ? { ...x, quantity: Math.max(1, Number(e.target.value)) } : x
                            )
                          )
                        }
                        className="h-7 w-16 rounded-sm border border-border-strong bg-surface px-2 text-right tabular-nums"
                      />
                      <span className="text-muted">x</span>
                      <input
                        type="number"
                        min={0}
                        value={it.unitPrice}
                        onChange={(e) =>
                          setEditItems((prev) =>
                            prev.map((x, i) =>
                              i === idx ? { ...x, unitPrice: Math.max(0, Number(e.target.value)) } : x
                            )
                          )
                        }
                        className="h-7 w-24 rounded-sm border border-border-strong bg-surface px-2 text-right tabular-nums"
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Status Timeline */}
            <div className="space-y-2">
              <h4 className="text-xs font-semibold uppercase tracking-wider text-muted">
                Status History
              </h4>
              <div className="space-y-1.5">
                {editing.statusHistory.map((h) => (
                  <div
                    key={h.id}
                    className="flex items-center justify-between rounded-md border border-border bg-subtle/40 px-3 py-2 text-xs"
                  >
                    <div>
                      <Badge variant={statusBadgeVariant(h.toStatus)}>{h.toStatus}</Badge>
                      <span className="ml-2 text-secondary">{h.note}</span>
                    </div>
                    <div className="text-[11px] text-muted">
                      {h.actorName} • {formatDateTime(h.createdAt)}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </Modal>

      {/* Printable Invoice Modal */}
      <Modal
        open={Boolean(invoiceOrder)}
        onClose={() => setInvoiceOrder(null)}
        title="Printable Invoice"
        size="lg"
        footer={
          <>
            <Button variant="outline" size="sm" onClick={() => setInvoiceOrder(null)}>
              Close
            </Button>
            <Button size="sm" onClick={() => window.print()}>
              <Printer className="h-3.5 w-3.5" />
              Print A4 Invoice
            </Button>
          </>
        }
      >
        {invoiceOrder && (
          <div className="rounded-md border border-border bg-white p-6 text-xs text-black space-y-5">
            <div className="flex items-start justify-between border-b border-gray-300 pb-4">
              <div>
                <h3 className="text-lg font-bold">{config.branding.storeName}</h3>
                <p className="text-gray-600">{config.contacts.address}</p>
                <p className="text-gray-600">{config.contacts.phone} • {config.contacts.supportEmail}</p>
              </div>
              <div className="text-right">
                <div className="text-sm font-bold">INVOICE</div>
                <div className="font-mono font-semibold">{invoiceOrder.orderNumber}</div>
                <div className="text-gray-600">{formatDateTime(invoiceOrder.createdAt)}</div>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <div className="font-semibold uppercase text-[10px] text-gray-500">Bill / Ship To</div>
                <div className="font-semibold mt-1">{invoiceOrder.customerName}</div>
                <div>{invoiceOrder.customerPhone}</div>
                <div>{invoiceOrder.shippingAddress}, {invoiceOrder.shippingCity}</div>
              </div>
              <div className="text-right">
                <div className="font-semibold uppercase text-[10px] text-gray-500">Delivery & Payment</div>
                <div className="mt-1">{invoiceOrder.shippingMethodName}</div>
                <div>Method: {invoiceOrder.paymentMethod} ({invoiceOrder.paymentStatus})</div>
                {invoiceOrder.courierName && (
                  <div>Courier: {invoiceOrder.courierName} ({invoiceOrder.trackingCode})</div>
                )}
              </div>
            </div>

            <table className="w-full border-collapse text-left">
              <thead>
                <tr className="border-y border-gray-300 text-[10px] uppercase text-gray-600">
                  <th className="py-2">Item</th>
                  <th className="py-2">SKU</th>
                  <th className="py-2 text-right">Qty</th>
                  <th className="py-2 text-right">Unit</th>
                  <th className="py-2 text-right">Total</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200">
                {invoiceOrder.items.map((it) => (
                  <tr key={it.id}>
                    <td className="py-2">
                      <div className="font-medium">{it.productTitle}</div>
                      <div className="text-[10px] text-gray-500">{it.variantName}</div>
                    </td>
                    <td className="py-2 font-mono">{it.sku}</td>
                    <td className="py-2 text-right tabular-nums">{it.quantity}</td>
                    <td className="py-2 text-right tabular-nums">{formatPrice(it.unitPrice)}</td>
                    <td className="py-2 text-right font-semibold tabular-nums">{formatPrice(it.lineTotal)}</td>
                  </tr>
                ))}
              </tbody>
            </table>

            <div className="ml-auto w-60 space-y-1 border-t border-gray-300 pt-3">
              <div className="flex justify-between">
                <span>Subtotal</span>
                <span>{formatPrice(invoiceOrder.subtotal)}</span>
              </div>
              <div className="flex justify-between">
                <span>Shipping</span>
                <span>{formatPrice(invoiceOrder.shippingFee)}</span>
              </div>
              {invoiceOrder.discountTotal > 0 && (
                <div className="flex justify-between">
                  <span>Discount</span>
                  <span>-{formatPrice(invoiceOrder.discountTotal)}</span>
                </div>
              )}
              <div className="flex justify-between text-sm font-bold border-t border-gray-300 pt-1.5">
                <span>Grand Total</span>
                <span>{formatPrice(invoiceOrder.grandTotal)}</span>
              </div>
            </div>
          </div>
        )}
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        title="Delete Order"
        description={`Permanently delete order ${deleteTarget?.orderNumber}? This action is recorded in the audit log.`}
        confirmLabel="Delete Order"
        destructive
      />
    </CrudPageShell>
  );
}
