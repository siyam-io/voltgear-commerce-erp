"use client";

import React, { useState } from "react";
import { useSearchParams } from "next/navigation";
import { Search, Truck, CheckCircle2, Package } from "lucide-react";
import { CurrencyDisplay } from "@/components/shared/CurrencyDisplay";
import { Breadcrumb, Button, Input, Badge, useToast } from "@/components/ui";
import { formatDateTime } from "@/lib/utils";

interface TrackedOrder {
  orderNumber: string;
  customerName: string;
  customerPhone: string;
  shippingAddress: string;
  shippingCity: string;
  shippingMethodName: string;
  subtotal: number;
  shippingFee: number;
  discountTotal: number;
  grandTotal: number;
  status: string;
  paymentMethod: string;
  paymentStatus: string;
  courierName: string | null;
  trackingCode: string | null;
  createdAt: string;
  items: Array<{
    id: string;
    productTitle: string;
    variantName: string;
    sku: string;
    quantity: number;
    lineTotal: number;
  }>;
  statusHistory: Array<{
    id: string;
    toStatus: string;
    note: string | null;
    createdAt: string;
  }>;
}

const STEPS = ["PENDING", "CONFIRMED", "PROCESSING", "SHIPPED", "DELIVERED"];

export function TrackOrderClient() {
  const sp = useSearchParams();
  const { toast } = useToast();
  const [orderNumber, setOrderNumber] = useState(sp.get("orderNumber") || "");
  const [phone, setPhone] = useState("");
  const [loading, setLoading] = useState(false);
  const [order, setOrder] = useState<TrackedOrder | null>(null);

  const handleLookup = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setOrder(null);
    try {
      const res = await fetch(
        `/api/storefront/orders/track?orderNumber=${encodeURIComponent(orderNumber)}&phone=${encodeURIComponent(phone)}`,
        { cache: "no-store" }
      );
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Order not found");
      setOrder(data.order);
    } catch (err) {
      toast({
        type: "error",
        title: "Lookup failed",
        description: err instanceof Error ? err.message : "Check order number and phone",
      });
    } finally {
      setLoading(false);
    }
  };

  const currentStepIdx = order ? STEPS.indexOf(order.status) : -1;

  return (
    <div className="mx-auto max-w-4xl px-4 py-8 space-y-6">
      <div className="space-y-1">
        <Breadcrumb items={[{ label: "Home", href: "/" }, { label: "Track Order" }]} />
        <h1 className="text-2xl font-bold tracking-tight text-primary">Track Your Order</h1>
        <p className="text-xs text-muted">
          Enter your Order Number and Phone Number — no account login required.
        </p>
      </div>

      <form
        onSubmit={handleLookup}
        className="grid grid-cols-1 gap-3 rounded-lg border border-border bg-surface p-5 sm:grid-cols-12 items-end"
      >
        <div className="sm:col-span-5">
          <Input
            label="Order Number"
            value={orderNumber}
            onChange={(e) => setOrderNumber(e.target.value.toUpperCase())}
            placeholder="VG-261201-10400"
            required
          />
        </div>
        <div className="sm:col-span-5">
          <Input
            label="Phone Number"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder="+8801819223344"
            required
          />
        </div>
        <div className="sm:col-span-2">
          <Button type="submit" className="w-full" loading={loading}>
            <Search className="h-4 w-4" aria-hidden="true" />
            Track
          </Button>
        </div>
      </form>

      {order && (
        <div
          role="region"
          aria-live="polite"
          aria-label={`Order ${order.orderNumber} status`}
          className="rounded-lg border border-border bg-surface p-6 space-y-6"
        >
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-4">
            <div>
              <h2 className="font-mono text-base font-bold text-primary">{order.orderNumber}</h2>
              <div className="text-xs text-muted">Placed on {formatDateTime(order.createdAt)}</div>
            </div>
            <div className="flex items-center gap-2">
              <Badge variant={order.status === "DELIVERED" ? "success" : "info"}>
                {order.status}
              </Badge>
              <Badge variant={order.paymentStatus === "PAID" ? "success" : "warning"}>
                {order.paymentMethod} • {order.paymentStatus}
              </Badge>
            </div>
          </div>

          <div className="grid grid-cols-5 gap-2">
            {STEPS.map((step, idx) => {
              const reached = currentStepIdx >= idx;
              return (
                <div key={step} className="space-y-1.5 text-center">
                  <div
                    className={`mx-auto flex h-7 w-7 items-center justify-center rounded-full border text-xs font-semibold ${
                      reached
                        ? "border-accent bg-accent text-accent-foreground"
                        : "border-border bg-subtle text-muted"
                    }`}
                  >
                    {reached ? <CheckCircle2 className="h-4 w-4" aria-hidden="true" /> : idx + 1}
                  </div>
                  <div className={`text-[10px] font-medium ${reached ? "text-primary" : "text-muted"}`}>
                    {step}
                  </div>
                </div>
              );
            })}
          </div>

          {order.courierName && (
            <div className="flex items-center gap-3 rounded-md border border-border bg-subtle/40 p-3.5 text-xs">
              <Truck className="h-4 w-4 text-primary shrink-0" aria-hidden="true" />
              <div>
                <span className="font-semibold text-primary">Courier: {order.courierName}</span>
                {order.trackingCode && (
                  <span className="ml-2 font-mono text-secondary">
                    Tracking: {order.trackingCode}
                  </span>
                )}
              </div>
            </div>
          )}

          <div className="space-y-2">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-muted flex items-center gap-1.5">
              <Package className="h-3.5 w-3.5" aria-hidden="true" />
              Items ({order.items.length})
            </h3>
            <div className="divide-y divide-border rounded-md border border-border">
              {order.items.map((it) => (
                <div key={it.id} className="flex items-center justify-between px-3.5 py-2.5 text-xs">
                  <div>
                    <div className="font-medium text-primary">{it.productTitle}</div>
                    <div className="font-mono text-[11px] text-muted">
                      {it.variantName} • Qty {it.quantity}
                    </div>
                  </div>
                  <div className="font-semibold text-primary">
                    <CurrencyDisplay amount={it.lineTotal} />
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="ml-auto max-w-xs space-y-1 text-xs">
            <div className="flex justify-between text-secondary">
              <span>Subtotal</span>
              <CurrencyDisplay amount={order.subtotal} />
            </div>
            <div className="flex justify-between text-secondary">
              <span>Shipping ({order.shippingMethodName})</span>
              <CurrencyDisplay amount={order.shippingFee} />
            </div>
            <div className="flex justify-between border-t border-border pt-1.5 text-sm font-bold text-primary">
              <span>Total</span>
              <CurrencyDisplay amount={order.grandTotal} />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
