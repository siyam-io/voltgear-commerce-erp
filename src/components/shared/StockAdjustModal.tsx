"use client";

import React, { useState } from "react";
import { Modal } from "@/components/ui/Modal";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Select } from "@/components/ui/Select";
import { useToast } from "@/components/ui/Toast";

export interface StockAdjustTarget {
  variantId: string;
  productTitle: string;
  variantName: string;
  sku: string;
  currentStock: number;
}

export function StockAdjustModal({
  target,
  onClose,
  onSuccess,
}: {
  target: StockAdjustTarget | null;
  onClose: () => void;
  onSuccess: () => void;
}) {
  const { toast } = useToast();
  const [type, setType] = useState<"STOCK_IN" | "STOCK_OUT" | "ADJUSTMENT" | "RETURN">("STOCK_IN");
  const [quantity, setQuantity] = useState("10");
  const [reason, setReason] = useState("Supplier restock shipment");
  const [referenceId, setReferenceId] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!target) return;
    setLoading(true);
    try {
      const res = await fetch("/api/admin/stock", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          variantId: target.variantId,
          type,
          quantity: Number(quantity),
          reason,
          referenceId: referenceId || undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Stock adjustment failed");
      toast({
        type: "success",
        title: "Stock updated",
        description: `${target.sku} is now ${data.variant.stock} units.`,
      });
      onSuccess();
      onClose();
    } catch (err) {
      toast({
        type: "error",
        title: "Adjustment failed",
        description: err instanceof Error ? err.message : "Unknown error",
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <Modal
      open={Boolean(target)}
      onClose={onClose}
      title="Adjust Inventory Stock"
      description={
        target ? `${target.productTitle} — ${target.variantName} (${target.sku})` : undefined
      }
      size="sm"
      footer={
        <>
          <Button variant="outline" size="sm" onClick={onClose} disabled={loading}>
            Cancel
          </Button>
          <Button size="sm" onClick={handleSubmit} loading={loading}>
            Record Movement
          </Button>
        </>
      }
    >
      {target && (
        <form onSubmit={handleSubmit} className="space-y-3.5">
          <div className="flex items-center justify-between rounded-md border border-border bg-subtle px-3 py-2 text-xs">
            <span className="text-muted">Current On-Hand Stock</span>
            <span className="font-mono font-semibold text-primary tabular-nums">
              {target.currentStock} units
            </span>
          </div>

          <Select
            label="Movement Type"
            value={type}
            onChange={(e) => setType(e.target.value as typeof type)}
            options={[
              { value: "STOCK_IN", label: "STOCK_IN (Restock / Purchase)" },
              { value: "STOCK_OUT", label: "STOCK_OUT (Damage / Write-off)" },
              { value: "ADJUSTMENT", label: "ADJUSTMENT (Audit Correction +/-)" },
              { value: "RETURN", label: "RETURN (Customer Return to Stock)" },
            ]}
          />

          <Input
            label={type === "ADJUSTMENT" ? "Quantity Delta (+/-)" : "Quantity"}
            type="number"
            value={quantity}
            onChange={(e) => setQuantity(e.target.value)}
            required
          />

          <Input
            label="Reason"
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            placeholder="e.g. PO #4091 from Anker Distributor"
            required
          />

          <Input
            label="Reference ID (Optional)"
            value={referenceId}
            onChange={(e) => setReferenceId(e.target.value)}
            placeholder="Invoice or Purchase Order #"
          />
        </form>
      )}
    </Modal>
  );
}
