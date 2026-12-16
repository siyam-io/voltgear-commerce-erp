"use client";

import React from "react";
import { Printer } from "lucide-react";
import { Button, Modal } from "@/components/ui";
import { formatDateTime } from "@/lib/utils";

export interface PosReceiptOrder {
  id: string;
  orderNumber: string;
  customerName: string;
  customerPhone: string;
  subtotal: number;
  discountTotal: number;
  taxTotal: number;
  grandTotal: number;
  paymentMethod: string;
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
}

export function PosReceiptModal({
  receiptOrder,
  receiptFormat,
  onFormatChange,
  onClose,
  storeName,
  address,
  phone,
  formatPrice,
}: {
  receiptOrder: PosReceiptOrder | null;
  receiptFormat: "THERMAL" | "A4";
  onFormatChange: (fmt: "THERMAL" | "A4") => void;
  onClose: () => void;
  storeName: string;
  address: string;
  phone: string;
  formatPrice: (amount: number | string | null | undefined) => string;
}) {
  return (
    <Modal
      open={Boolean(receiptOrder)}
      onClose={onClose}
      title="Sale Completed — Receipt & Invoice"
      size="lg"
      footer={
        <>
          <div className="mr-auto flex items-center gap-1.5">
            <Button
              variant={receiptFormat === "THERMAL" ? "primary" : "outline"}
              size="sm"
              onClick={() => onFormatChange("THERMAL")}
            >
              80mm Thermal
            </Button>
            <Button
              variant={receiptFormat === "A4" ? "primary" : "outline"}
              size="sm"
              onClick={() => onFormatChange("A4")}
            >
              A4 Invoice
            </Button>
          </div>
          <Button variant="outline" size="sm" onClick={onClose}>
            Close
          </Button>
          <Button size="sm" onClick={() => window.print()}>
            <Printer className="h-3.5 w-3.5" aria-hidden="true" />
            Print Receipt
          </Button>
        </>
      }
    >
      {receiptOrder && (
        <div
          className={
            receiptFormat === "THERMAL"
              ? "mx-auto w-[302px] rounded-md border border-border bg-white p-4 font-mono text-[11px] text-black"
              : "rounded-md border border-border bg-white p-6 text-xs text-black"
          }
        >
          <div className="text-center border-b border-dashed border-gray-400 pb-2.5 mb-2.5">
            <div className="text-sm font-bold uppercase">{storeName}</div>
            <div>{address}</div>
            <div>Tel: {phone}</div>
          </div>
          <div className="flex justify-between mb-1">
            <span>Receipt #:</span>
            <span className="font-bold">{receiptOrder.orderNumber}</span>
          </div>
          <div className="flex justify-between mb-1">
            <span>Date:</span>
            <span>{formatDateTime(receiptOrder.createdAt)}</span>
          </div>
          <div className="flex justify-between mb-2">
            <span>Customer:</span>
            <span>{receiptOrder.customerName}</span>
          </div>
          <div className="border-y border-dashed border-gray-400 py-2 my-2 space-y-1.5">
            {receiptOrder.items.map((it) => (
              <div key={it.id} className="flex justify-between gap-2">
                <div>
                  <div className="font-semibold">{it.productTitle}</div>
                  <div className="text-[10px] text-gray-600">
                    {it.quantity} x {formatPrice(it.unitPrice)} ({it.sku})
                  </div>
                </div>
                <div className="font-semibold tabular-nums">{formatPrice(it.lineTotal)}</div>
              </div>
            ))}
          </div>
          <div className="space-y-1">
            <div className="flex justify-between">
              <span>Subtotal</span>
              <span>{formatPrice(receiptOrder.subtotal)}</span>
            </div>
            {receiptOrder.discountTotal > 0 && (
              <div className="flex justify-between">
                <span>Discount</span>
                <span>-{formatPrice(receiptOrder.discountTotal)}</span>
              </div>
            )}
            <div className="flex justify-between text-sm font-bold border-t border-gray-400 pt-1">
              <span>TOTAL ({receiptOrder.paymentMethod})</span>
              <span>{formatPrice(receiptOrder.grandTotal)}</span>
            </div>
          </div>
          <div className="mt-4 text-center text-[10px] text-gray-600">
            Retain this receipt for official warranty claims.
          </div>
        </div>
      )}
    </Modal>
  );
}
