"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ShieldCheck, Tag, Truck, CreditCard } from "lucide-react";
import { useSite } from "@/components/shared/SiteProvider";
import { CurrencyDisplay } from "@/components/shared/CurrencyDisplay";
import { Breadcrumb, Button, Input, Textarea, Badge, EmptyState, useToast } from "@/components/ui";

export default function CheckoutPage() {
  const router = useRouter();
  const { config, cart, cartSubtotal, clearCart } = useSite();
  const { toast } = useToast();

  const [customerName, setCustomerName] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");
  const [customerEmail, setCustomerEmail] = useState("");
  const [shippingAddress, setShippingAddress] = useState("");
  const [shippingCity, setShippingCity] = useState("Dhaka");
  const [shippingMethodId, setShippingMethodId] = useState(config.shippingMethods[0]?.id || "");
  const [paymentMethod, setPaymentMethod] = useState<"COD" | "SSLCOMMERZ" | "MFS">("COD");
  const [notes, setNotes] = useState("");

  const [couponCode, setCouponCode] = useState("");
  const [appliedCoupon, setAppliedCoupon] = useState<{ code: string; discount: number } | null>(null);
  const [submitting, setSubmitting] = useState(false);

  // Pre-fill if logged in
  useEffect(() => {
    fetch("/api/auth/me", { cache: "no-store" })
      .then((r) => r.json())
      .then((d) => {
        if (d.user) {
          setCustomerName(d.user.name || "");
          setCustomerEmail(d.user.email || "");
          setCustomerPhone(d.user.phone || "");
          if (d.user.address) setShippingAddress(d.user.address);
          if (d.user.city) setShippingCity(d.user.city);
        }
      })
      .catch(() => {});
  }, []);

  const selectedShipping = config.shippingMethods.find((m) => m.id === shippingMethodId);
  const shippingFee = selectedShipping
    ? selectedShipping.freeThreshold !== null && cartSubtotal >= selectedShipping.freeThreshold
      ? 0
      : selectedShipping.baseFee
    : 0;
  const discount = appliedCoupon?.discount ?? 0;
  const grandTotal = Math.max(0, cartSubtotal - discount + shippingFee);

  const handleApplyCoupon = async () => {
    if (!couponCode.trim()) return;
    const res = await fetch("/api/coupons/validate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ code: couponCode, subtotal: cartSubtotal }),
    });
    const d = await res.json();
    if (!res.ok || !d.valid) {
      toast({ type: "error", title: "Coupon invalid", description: d.message });
      setAppliedCoupon(null);
      return;
    }
    setAppliedCoupon({ code: d.code, discount: d.discount });
    toast({ type: "success", title: "Coupon applied", description: d.message });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (cart.length === 0) return;
    setSubmitting(true);
    try {
      const res = await fetch("/api/storefront/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          customerName,
          customerPhone,
          customerEmail: customerEmail || "",
          shippingAddress,
          shippingCity,
          shippingMethodId: shippingMethodId || null,
          paymentMethod,
          couponCode: appliedCoupon?.code || null,
          notes: notes || null,
          items: cart.map((i) => ({ variantId: i.variantId, quantity: i.quantity })),
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Order placement failed");

      clearCart();
      toast({ type: "success", title: "Order confirmed", description: data.order.orderNumber });
      router.push(`/order-success/${encodeURIComponent(data.order.orderNumber)}`);
    } catch (err) {
      toast({
        type: "error",
        title: "Checkout failed",
        description: err instanceof Error ? err.message : "Error",
      });
    } finally {
      setSubmitting(false);
    }
  };

  if (cart.length === 0) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-12">
        <EmptyState
          title="Your shopping bag is empty"
          description="Add mobile accessories to your bag before checking out."
          action={
            <Link href="/products">
              <Button size="sm">Browse Products</Button>
            </Link>
          }
        />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 space-y-6">
      <div className="space-y-1">
        <Breadcrumb items={[{ label: "Home", href: "/" }, { label: "Checkout" }]} />
        <h1 className="text-2xl font-bold tracking-tight text-primary">Checkout</h1>
        <p className="text-xs text-muted">
          {config.auth.allowGuestCheckout
            ? "Guest checkout enabled — no account login required."
            : "Account login required to complete checkout."}
        </p>
      </div>

      <form onSubmit={handleSubmit} className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="lg:col-span-7 space-y-5">
          {/* Contact & Shipping Details */}
          <div className="rounded-lg border border-border bg-surface p-5 space-y-4">
            <h2 className="text-sm font-semibold text-primary">1. Delivery Details</h2>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <Input
                label="Full Name"
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
                required
              />
              <Input
                label="Phone Number"
                value={customerPhone}
                onChange={(e) => setCustomerPhone(e.target.value)}
                placeholder="+8801XXXXXXXXX"
                required
              />
              <Input
                label="Email (Optional for receipt)"
                type="email"
                value={customerEmail}
                onChange={(e) => setCustomerEmail(e.target.value)}
              />
              <Input
                label="City / District"
                value={shippingCity}
                onChange={(e) => setShippingCity(e.target.value)}
                required
              />
            </div>
            <Textarea
              label="Full Delivery Address"
              value={shippingAddress}
              onChange={(e) => setShippingAddress(e.target.value)}
              placeholder="House, Road, Area, Landmark..."
              rows={2}
              required
            />
            <Input
              label="Order Notes (Optional)"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Delivery timing preference or call before arrival..."
            />
          </div>

          {/* Shipping Zone Selector */}
          <div className="rounded-lg border border-border bg-surface p-5 space-y-3">
            <div className="flex items-center gap-2">
              <Truck className="h-4 w-4 text-muted" />
              <h2 className="text-sm font-semibold text-primary">2. Shipping Method</h2>
            </div>
            <div className="space-y-2">
              {config.shippingMethods.map((m) => {
                const isFree = m.freeThreshold !== null && cartSubtotal >= m.freeThreshold;
                const active = shippingMethodId === m.id;
                return (
                  <label
                    key={m.id}
                    className={`flex cursor-pointer items-center justify-between rounded-md border p-3.5 text-xs transition-colors ${
                      active ? "border-accent bg-accent-soft" : "border-border bg-canvas"
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <input
                        type="radio"
                        name="shippingMethod"
                        checked={active}
                        onChange={() => setShippingMethodId(m.id)}
                        className="accent-accent"
                      />
                      <div>
                        <div className="font-semibold text-primary">{m.name}</div>
                        <div className="text-muted">
                          {m.zone} • {m.estimatedDays}
                        </div>
                      </div>
                    </div>
                    <div className="font-semibold text-primary">
                      {isFree ? <Badge variant="success">FREE</Badge> : <CurrencyDisplay amount={m.baseFee} />}
                    </div>
                  </label>
                );
              })}
            </div>
          </div>

          {/* Payment Method */}
          <div className="rounded-lg border border-border bg-surface p-5 space-y-3">
            <div className="flex items-center gap-2">
              <CreditCard className="h-4 w-4 text-muted" />
              <h2 className="text-sm font-semibold text-primary">3. Payment Method</h2>
            </div>
            <div className="space-y-2">
              {config.payments.codEnabled && (
                <label
                  className={`flex cursor-pointer items-start gap-3 rounded-md border p-3.5 text-xs ${
                    paymentMethod === "COD" ? "border-accent bg-accent-soft" : "border-border bg-canvas"
                  }`}
                >
                  <input
                    type="radio"
                    name="paymentMethod"
                    checked={paymentMethod === "COD"}
                    onChange={() => setPaymentMethod("COD")}
                    className="mt-0.5 accent-accent"
                  />
                  <div>
                    <div className="font-semibold text-primary">Cash on Delivery (COD)</div>
                    <div className="text-muted mt-0.5">{config.payments.codInstructions}</div>
                  </div>
                </label>
              )}

              {config.payments.sslcommerzEnabled && (
                <label
                  className={`flex cursor-pointer items-start gap-3 rounded-md border p-3.5 text-xs ${
                    paymentMethod === "SSLCOMMERZ" ? "border-accent bg-accent-soft" : "border-border bg-canvas"
                  }`}
                >
                  <input
                    type="radio"
                    name="paymentMethod"
                    checked={paymentMethod === "SSLCOMMERZ"}
                    onChange={() => setPaymentMethod("SSLCOMMERZ")}
                    className="mt-0.5 accent-accent"
                  />
                  <div>
                    <div className="flex items-center gap-2 font-semibold text-primary">
                      <span>SSLCommerz Online Payment</span>
                      {config.payments.sslcommerzSandbox && <Badge variant="info">Sandbox</Badge>}
                    </div>
                    <div className="text-muted mt-0.5">
                      Pay instantly via Visa, Mastercard, bKash, Nagad, or NexusPay.
                    </div>
                  </div>
                </label>
              )}

              {config.payments.mfsEnabled && (
                <label
                  className={`flex cursor-pointer items-start gap-3 rounded-md border p-3.5 text-xs ${
                    paymentMethod === "MFS" ? "border-accent bg-accent-soft" : "border-border bg-canvas"
                  }`}
                >
                  <input
                    type="radio"
                    name="paymentMethod"
                    checked={paymentMethod === "MFS"}
                    onChange={() => setPaymentMethod("MFS")}
                    className="mt-0.5 accent-accent"
                  />
                  <div>
                    <div className="font-semibold text-primary">Manual MFS Transfer (bKash / Nagad)</div>
                    <div className="text-muted mt-0.5">{config.payments.mfsInstructions}</div>
                  </div>
                </label>
              )}
            </div>
          </div>
        </div>

        {/* Order Summary Sidebar */}
        <div className="lg:col-span-5">
          <div className="sticky top-24 rounded-lg border border-border bg-surface p-5 space-y-4">
            <h2 className="text-sm font-semibold text-primary">Order Summary</h2>
            <div className="divide-y divide-border max-h-64 overflow-y-auto">
              {cart.map((item) => (
                <div key={item.variantId} className="flex items-center justify-between gap-3 py-2.5 text-xs">
                  <div className="min-w-0">
                    <div className="truncate font-medium text-primary">{item.title}</div>
                    <div className="font-mono text-[10px] text-muted">
                      {item.variantName} • Qty {item.quantity}
                    </div>
                  </div>
                  <div className="font-semibold text-primary shrink-0">
                    <CurrencyDisplay amount={item.price * item.quantity} />
                  </div>
                </div>
              ))}
            </div>

            <div className="flex gap-2 border-t border-border pt-3">
              <Input
                value={couponCode}
                onChange={(e) => setCouponCode(e.target.value.toUpperCase())}
                placeholder="Coupon code (e.g. VOLT10)"
                leftIcon={<Tag className="h-3.5 w-3.5" />}
              />
              <Button type="button" variant="outline" size="sm" onClick={handleApplyCoupon}>
                Apply
              </Button>
            </div>

            <div className="space-y-1.5 border-t border-border pt-3 text-xs">
              <div className="flex justify-between text-secondary">
                <span>Subtotal</span>
                <CurrencyDisplay amount={cartSubtotal} />
              </div>
              <div className="flex justify-between text-secondary">
                <span>Shipping</span>
                <CurrencyDisplay amount={shippingFee} />
              </div>
              {discount > 0 && (
                <div className="flex justify-between text-status-success">
                  <span>Coupon ({appliedCoupon?.code})</span>
                  <span>-<CurrencyDisplay amount={discount} /></span>
                </div>
              )}
              <div className="flex justify-between border-t border-border pt-2.5 text-base font-bold text-primary">
                <span>Total Payable</span>
                <CurrencyDisplay amount={grandTotal} />
              </div>
            </div>

            <Button type="submit" size="lg" className="w-full" loading={submitting}>
              Place Order
            </Button>

            <p className="flex items-center justify-center gap-1.5 text-[11px] text-muted">
              <ShieldCheck className="h-3.5 w-3.5" />
              Atomic inventory reservation & official warranty coverage
            </p>
          </div>
        </div>
      </form>
    </div>
  );
}
