"use client";

import React from "react";
import { Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { FileUpload } from "@/components/ui/FileUpload";

export interface VariantDraft {
  id?: string;
  name: string;
  color: string;
  connectorType: string;
  capacity: string;
  sku: string;
  barcode: string;
  price: number;
  compareAtPrice: number | "";
  costPrice: number;
  stock: number;
  lowStockThreshold: number;
  image: string;
}

export function VariantMatrixEditor({
  variants,
  onChange,
  defaultPrice = 0,
  defaultCost = 0,
}: {
  variants: VariantDraft[];
  onChange: (next: VariantDraft[]) => void;
  defaultPrice?: number;
  defaultCost?: number;
}) {
  const addRow = () => {
    const idx = variants.length + 1;
    onChange([
      ...variants,
      {
        name: `Standard Variant ${idx}`,
        color: "Black",
        connectorType: "USB-C",
        capacity: "Standard",
        sku: `SKU-${Date.now().toString().slice(-5)}-${idx}`,
        barcode: "",
        price: defaultPrice,
        compareAtPrice: "",
        costPrice: defaultCost,
        stock: 10,
        lowStockThreshold: 5,
        image: "",
      },
    ]);
  };

  const updateRow = (index: number, patch: Partial<VariantDraft>) => {
    onChange(variants.map((v, i) => (i === index ? { ...v, ...patch } : v)));
  };

  const removeRow = (index: number) => {
    if (variants.length <= 1) return;
    onChange(variants.filter((_, i) => i !== index));
  };

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <div>
          <h4 className="text-xs font-semibold uppercase tracking-wider text-secondary">
            Variant Matrix & Stock
          </h4>
          <p className="text-xs text-muted">
            Define SKU, connector/wattage/color variants, pricing, and alert thresholds.
          </p>
        </div>
        <Button type="button" variant="outline" size="sm" onClick={addRow}>
          <Plus className="h-3.5 w-3.5" />
          Add Variant
        </Button>
      </div>

      <div className="space-y-2.5">
        {variants.map((v, idx) => (
          <div
            key={v.id || idx}
            className="rounded-md border border-border bg-subtle/40 p-3 space-y-2.5"
          >
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-4">
              <input
                type="text"
                value={v.name}
                onChange={(e) => updateRow(idx, { name: e.target.value })}
                placeholder="Variant label (e.g. Black / 65W)"
                className="h-8 rounded-md border border-border-strong bg-surface px-2.5 text-xs text-primary sm:col-span-2"
              />
              <input
                type="text"
                value={v.sku}
                onChange={(e) => updateRow(idx, { sku: e.target.value.toUpperCase() })}
                placeholder="Unique SKU"
                className="h-8 rounded-md border border-border-strong bg-surface px-2.5 font-mono text-xs text-primary"
              />
              <input
                type="text"
                value={v.barcode}
                onChange={(e) => updateRow(idx, { barcode: e.target.value })}
                placeholder="Barcode (EAN/UPC)"
                className="h-8 rounded-md border border-border-strong bg-surface px-2.5 font-mono text-xs text-primary"
              />
            </div>

            <div className="grid grid-cols-2 gap-2 sm:grid-cols-6">
              <input
                type="text"
                value={v.color}
                onChange={(e) => updateRow(idx, { color: e.target.value })}
                placeholder="Color"
                className="h-8 rounded-md border border-border-strong bg-surface px-2.5 text-xs text-primary"
              />
              <input
                type="text"
                value={v.connectorType}
                onChange={(e) => updateRow(idx, { connectorType: e.target.value })}
                placeholder="Port / Connector"
                className="h-8 rounded-md border border-border-strong bg-surface px-2.5 text-xs text-primary"
              />
              <input
                type="text"
                value={v.capacity}
                onChange={(e) => updateRow(idx, { capacity: e.target.value })}
                placeholder="Wattage / Cap."
                className="h-8 rounded-md border border-border-strong bg-surface px-2.5 text-xs text-primary"
              />
              <input
                type="number"
                value={v.price}
                onChange={(e) => updateRow(idx, { price: Number(e.target.value) })}
                placeholder="Price"
                className="h-8 rounded-md border border-border-strong bg-surface px-2.5 text-xs tabular-nums text-primary"
              />
              <input
                type="number"
                value={v.stock}
                onChange={(e) => updateRow(idx, { stock: Number(e.target.value) })}
                placeholder="Stock Qty"
                className="h-8 rounded-md border border-border-strong bg-surface px-2.5 text-xs tabular-nums text-primary"
              />
              <div className="flex items-center gap-1.5">
                <input
                  type="number"
                  value={v.lowStockThreshold}
                  onChange={(e) => updateRow(idx, { lowStockThreshold: Number(e.target.value) })}
                  placeholder="Low Alert"
                  title="Low Stock Threshold"
                  className="h-8 w-full rounded-md border border-border-strong bg-surface px-2 text-xs tabular-nums text-primary"
                />
                {variants.length > 1 && (
                  <button
                    type="button"
                    onClick={() => removeRow(idx)}
                    className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-md border border-border bg-surface text-status-danger hover:bg-status-danger-bg"
                    aria-label="Remove variant"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>
            </div>

            <FileUpload
              value={v.image}
              onChange={(url) => updateRow(idx, { image: url })}
              preset="product"
              folder="voltgear/products"
              compact
            />
          </div>
        ))}
      </div>
    </div>
  );
}
