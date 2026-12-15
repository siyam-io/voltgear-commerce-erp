"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  Search,
  Plus,
  Minus,
  Trash2,
  Printer,
  CheckCircle2,
  User,
  Tag,
  CreditCard,
} from "lucide-react";
import { CrudPageShell } from "@/components/shared/CrudPageShell";
import { CurrencyDisplay } from "@/components/shared/CurrencyDisplay";
import { useSite } from "@/components/shared/SiteProvider";
import { Button, Input, Select, Badge, Modal, useToast } from "@/components/ui";
import { formatDateTime } from "@/lib/utils";

interface PosVariant {
  id: string;
  name: string;
  color: string | null;
  connectorType: string | null;
  capacity: string | null;
  sku: string;
  barcode: string | null;
  price: number;
  stock: number;
  image: string | null;
}

interface PosProduct {
  id: string;
  title: string;
  images: string[];
  category: { id: string; name: string };
  brand: { id: string; name: string } | null;
  variants: PosVariant[];
}

interface PosCartLine {
  productId: string;
  variantId: string;
  productTitle: string;
  variantName: string;
  sku: string;
  unitPrice: number;
  quantity: number;
  maxStock: number;
  itemDiscount: number;
}

interface CompletedPosOrder {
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

export default function AdminPosPage() {
  const { config, formatPrice } = useSite();
  const { toast } = useToast();

  const [products, setProducts] = useState<PosProduct[]>([]);
  const [categories, setCategories] = useState<Array<{ id: string; name: string }>>([]);
  const [brands, setBrands] = useState<Array<{ id: string; name: string }>>([]);
  const [customers, setCustomers] = useState<Array<{ id: string; name: string; phone: string | null; email: string }>>([]);

  const [search, setSearch] = useState("");
  const [categoryId, setCategoryId] = useState("ALL");
  const [brandId, setBrandId] = useState("ALL");
  const [pickerProduct, setPickerProduct] = useState<PosProduct | null>(null);

  const [cart, setCart] = useState<PosCartLine[]>([]);
  const [selectedCustomerId, setSelectedCustomerId] = useState("WALKIN");
  const [walkinName, setWalkinName] = useState("Walk-in Customer");
  const [walkinPhone, setWalkinPhone] = useState("01700000000");
  const [cartDiscount, setCartDiscount] = useState(0);
  const [couponInput, setCouponInput] = useState("");
  const [appliedCoupon, setAppliedCoupon] = useState<{ code: string; discount: number } | null>(null);
  const [paymentMethod, setPaymentMethod] = useState<"CASH" | "CARD" | "SSLCOMMERZ" | "MFS">("CASH");
  const [submitting, setSubmitting] = useState(false);

  const [receiptOrder, setReceiptOrder] = useState<CompletedPosOrder | null>(null);
  const [receiptFormat, setReceiptFormat] = useState<"THERMAL" | "A4">("THERMAL");

  const loadPosData = useCallback(async () => {
    const res = await fetch("/api/admin/pos", { cache: "no-store" });
    if (res.ok) {
      const data = await res.json();
      setProducts(data.products || []);
      setCategories(data.categories || []);
      setBrands(data.brands || []);
      setCustomers(data.customers || []);
    }
  }, []);

  useEffect(() => {
    void loadPosData();
  }, [loadPosData]);

  const filteredProducts = useMemo(() => {
    const q = search.trim().toLowerCase();
    return products.filter((p) => {
      if (categoryId !== "ALL" && p.category.id !== categoryId) return false;
      if (brandId !== "ALL" && p.brand?.id !== brandId) return false;
      if (!q) return true;
      return (
        p.title.toLowerCase().includes(q) ||
        p.variants.some(
          (v) =>
            v.sku.toLowerCase().includes(q) ||
            (v.barcode && v.barcode.toLowerCase().includes(q)) ||
            v.name.toLowerCase().includes(q)
        )
      );
    });
  }, [products, search, categoryId, brandId]);

  const addVariantToCart = (product: PosProduct, variant: PosVariant) => {
    if (variant.stock <= 0) {
      toast({ type: "error", title: "Out of stock", description: `${variant.sku} has 0 stock.` });
      return;
    }
    setCart((prev) => {
      const existing = prev.find((l) => l.variantId === variant.id);
      if (existing) {
        if (existing.quantity >= variant.stock) return prev;
        return prev.map((l) =>
          l.variantId === variant.id ? { ...l, quantity: l.quantity + 1 } : l
        );
      }
      return [
        ...prev,
        {
          productId: product.id,
          variantId: variant.id,
          productTitle: product.title,
          variantName: variant.name,
          sku: variant.sku,
          unitPrice: variant.price,
          quantity: 1,
          maxStock: variant.stock,
          itemDiscount: 0,
        },
      ];
    });
    setPickerProduct(null);
  };

  // Instant barcode scan Enter handler
  const handleSearchKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key !== "Enter" || !search.trim()) return;
    const q = search.trim().toLowerCase();
    for (const p of products) {
      const exact = p.variants.find(
        (v) => v.sku.toLowerCase() === q || (v.barcode && v.barcode.toLowerCase() === q)
      );
      if (exact) {
        addVariantToCart(p, exact);
        setSearch("");
        return;
      }
    }
  };

  const subtotal = cart.reduce((s, l) => s + l.unitPrice * l.quantity, 0);
  const itemDiscountSum = cart.reduce((s, l) => s + l.itemDiscount, 0);
  const couponDiscount = appliedCoupon?.discount ?? 0;
  const grandTotal = Math.max(0, subtotal - itemDiscountSum - couponDiscount - cartDiscount);

  const applyCoupon = async () => {
    if (!couponInput.trim()) return;
    const res = await fetch("/api/coupons/validate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ code: couponInput, subtotal }),
    });
    const data = await res.json();
    if (!res.ok || !data.valid) {
      toast({ type: "error", title: "Invalid coupon", description: data.message });
      setAppliedCoupon(null);
      return;
    }
    setAppliedCoupon({ code: data.code, discount: data.discount });
    toast({ type: "success", title: "Coupon applied", description: data.message });
  };

  const completeSale = async () => {
    if (cart.length === 0) return;
    setSubmitting(true);
    try {
      const selectedCustomer = customers.find((c) => c.id === selectedCustomerId);
      const res = await fetch("/api/admin/pos", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          customerId: selectedCustomer ? selectedCustomer.id : null,
          customerName: selectedCustomer ? selectedCustomer.name : walkinName || "Walk-in Customer",
          customerPhone: selectedCustomer?.phone || walkinPhone || "N/A",
          customerEmail: selectedCustomer?.email || null,
          paymentMethod,
          couponCode: appliedCoupon?.code || null,
          cartDiscount,
          items: cart.map((l) => ({
            variantId: l.variantId,
            quantity: l.quantity,
            itemDiscount: l.itemDiscount,
          })),
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Sale failed");

      setReceiptOrder(data.order);
      setCart([]);
      setCartDiscount(0);
      setAppliedCoupon(null);
      setCouponInput("");
      toast({ type: "success", title: "Sale completed", description: `Receipt ${data.order.orderNumber}` });
      await loadPosData();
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

  return (
    <CrudPageShell
      title="POS Terminal"
      description="Scan barcode or SKU, pick variants with live stock, and issue thermal or A4 receipts."
    >
      <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
        {/* Left Catalog Pane */}
        <div className="space-y-4 xl:col-span-7">
          <div className="rounded-lg border border-border bg-surface p-3.5 space-y-3">
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              onKeyDown={handleSearchKeyDown}
              placeholder="Search by Product Name, SKU, or scan Barcode (press Enter)..."
              leftIcon={<Search className="h-4 w-4" />}
            />

            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={() => setCategoryId("ALL")}
                className={`rounded-md border px-2.5 py-1 text-xs font-medium transition-colors ${
                  categoryId === "ALL"
                    ? "border-accent bg-accent text-accent-foreground"
                    : "border-border bg-canvas text-secondary hover:text-primary"
                }`}
              >
                All Categories
              </button>
              {categories.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => setCategoryId(c.id)}
                  className={`rounded-md border px-2.5 py-1 text-xs font-medium transition-colors ${
                    categoryId === c.id
                      ? "border-accent bg-accent text-accent-foreground"
                      : "border-border bg-canvas text-secondary hover:text-primary"
                  }`}
                >
                  {c.name}
                </button>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-[11px] font-medium uppercase tracking-wider text-muted mr-1">
                Brand:
              </span>
              <button
                type="button"
                onClick={() => setBrandId("ALL")}
                className={`rounded-sm px-2 py-0.5 text-[11px] font-medium ${
                  brandId === "ALL" ? "bg-subtle text-primary" : "text-muted hover:text-primary"
                }`}
              >
                All
              </button>
              {brands.map((b) => (
                <button
                  key={b.id}
                  type="button"
                  onClick={() => setBrandId(b.id)}
                  className={`rounded-sm px-2 py-0.5 text-[11px] font-medium ${
                    brandId === b.id ? "bg-subtle text-primary" : "text-muted hover:text-primary"
                  }`}
                >
                  {b.name}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 md:grid-cols-3">
            {filteredProducts.map((product) => {
              const totalStock = product.variants.reduce((s, v) => s + v.stock, 0);
              const minPrice = Math.min(...product.variants.map((v) => v.price));
              return (
                <button
                  key={product.id}
                  type="button"
                  disabled={totalStock <= 0}
                  onClick={() => {
                    if (product.variants.length === 1) {
                      addVariantToCart(product, product.variants[0]);
                    } else {
                      setPickerProduct(product);
                    }
                  }}
                  className="flex flex-col rounded-lg border border-border bg-surface p-3 text-left transition-colors hover:border-border-strong disabled:opacity-45"
                >
                  <div className="aspect-[16/10] w-full overflow-hidden rounded-sm bg-subtle mb-2.5">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={product.images[0] || `/api/placeholder?title=${encodeURIComponent(product.title)}`}
                      alt={product.title}
                      className="h-full w-full object-cover"
                    />
                  </div>
                  <span className="text-[10px] font-mono uppercase text-muted">
                    {product.brand?.name || product.category.name}
                  </span>
                  <span className="mt-0.5 line-clamp-2 text-xs font-semibold text-primary">
                    {product.title}
                  </span>
                  <div className="mt-auto pt-2 flex items-center justify-between w-full">
                    <span className="text-sm font-semibold text-primary">
                      <CurrencyDisplay amount={minPrice} />
                    </span>
                    <Badge variant={totalStock > 5 ? "success" : totalStock > 0 ? "warning" : "danger"}>
                      {totalStock} in stock
                    </Badge>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Right Register / Cart Pane */}
        <div className="xl:col-span-5">
          <div className="sticky top-20 rounded-lg border border-border bg-surface shadow-xs overflow-hidden flex flex-col">
            <div className="border-b border-border px-4 py-3 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <CreditCard className="h-4 w-4 text-muted" />
                <h2 className="text-sm font-semibold text-primary">Active Register</h2>
              </div>
              <Badge variant="neutral">{cart.reduce((s, l) => s + l.quantity, 0)} items</Badge>
            </div>

            {/* Customer Selector */}
            <div className="border-b border-border p-3.5 space-y-2.5 bg-subtle/30">
              <div className="flex items-center gap-1.5 text-xs font-medium text-secondary">
                <User className="h-3.5 w-3.5" />
                Customer
              </div>
              <Select
                value={selectedCustomerId}
                onChange={(e) => setSelectedCustomerId(e.target.value)}
                options={[
                  { value: "WALKIN", label: "Walk-in Customer" },
                  ...customers.map((c) => ({
                    value: c.id,
                    label: `${c.name} (${c.phone || c.email})`,
                  })),
                ]}
              />
              {selectedCustomerId === "WALKIN" && (
                <div className="grid grid-cols-2 gap-2">
                  <Input
                    value={walkinName}
                    onChange={(e) => setWalkinName(e.target.value)}
                    placeholder="Customer name"
                  />
                  <Input
                    value={walkinPhone}
                    onChange={(e) => setWalkinPhone(e.target.value)}
                    placeholder="Phone number"
                  />
                </div>
              )}
            </div>

            {/* Cart Lines */}
            <div className="max-h-72 overflow-y-auto divide-y divide-border px-4">
              {cart.length === 0 ? (
                <div className="py-10 text-center text-xs text-muted">
                  Select products or scan barcode to add items to the counter cart.
                </div>
              ) : (
                cart.map((line) => (
                  <div key={line.variantId} className="py-3 space-y-2">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="truncate text-xs font-semibold text-primary">
                          {line.productTitle}
                        </p>
                        <p className="truncate font-mono text-[11px] text-muted">
                          {line.variantName} • {line.sku}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => setCart((p) => p.filter((x) => x.variantId !== line.variantId))}
                        className="text-muted hover:text-status-danger"
                        aria-label="Remove item"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() =>
                            setCart((p) =>
                              p.map((x) =>
                                x.variantId === line.variantId
                                  ? { ...x, quantity: Math.max(1, x.quantity - 1) }
                                  : x
                              )
                            )
                          }
                          className="h-6 w-6 inline-flex items-center justify-center rounded-sm border border-border bg-canvas"
                        >
                          <Minus className="h-3 w-3" />
                        </button>
                        <span className="w-7 text-center text-xs font-medium tabular-nums">
                          {line.quantity}
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            setCart((p) =>
                              p.map((x) =>
                                x.variantId === line.variantId
                                  ? { ...x, quantity: Math.min(x.maxStock, x.quantity + 1) }
                                  : x
                              )
                            )
                          }
                          className="h-6 w-6 inline-flex items-center justify-center rounded-sm border border-border bg-canvas"
                        >
                          <Plus className="h-3 w-3" />
                        </button>
                      </div>

                      <div className="flex items-center gap-2">
                        <input
                          type="number"
                          min={0}
                          value={line.itemDiscount}
                          onChange={(e) =>
                            setCart((p) =>
                              p.map((x) =>
                                x.variantId === line.variantId
                                  ? { ...x, itemDiscount: Math.max(0, Number(e.target.value)) }
                                  : x
                              )
                            )
                          }
                          title="Item discount"
                          placeholder="Disc."
                          className="h-6 w-16 rounded-sm border border-border bg-canvas px-1.5 text-right text-[11px] tabular-nums"
                        />
                        <span className="text-xs font-semibold text-primary tabular-nums min-w-[64px] text-right">
                          <CurrencyDisplay amount={line.unitPrice * line.quantity - line.itemDiscount} />
                        </span>
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>

            {/* Discounts, Coupon, Payment */}
            <div className="border-t border-border p-4 space-y-3 bg-subtle/20">
              <div className="flex gap-2">
                <Input
                  value={couponInput}
                  onChange={(e) => setCouponInput(e.target.value.toUpperCase())}
                  placeholder="Coupon code (e.g. VOLT10)"
                  leftIcon={<Tag className="h-3.5 w-3.5" />}
                />
                <Button type="button" variant="outline" size="sm" onClick={applyCoupon}>
                  Apply
                </Button>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <Input
                  label="Extra Cart Discount"
                  type="number"
                  min={0}
                  value={cartDiscount}
                  onChange={(e) => setCartDiscount(Math.max(0, Number(e.target.value)))}
                />
                <Select
                  label="Payment Method"
                  value={paymentMethod}
                  onChange={(e) => setPaymentMethod(e.target.value as typeof paymentMethod)}
                  options={[
                    { value: "CASH", label: "Cash" },
                    { value: "CARD", label: "Card / POS Machine" },
                    { value: "MFS", label: "MFS (bKash / Nagad)" },
                    { value: "SSLCOMMERZ", label: "SSLCommerz" },
                  ]}
                />
              </div>

              <div className="space-y-1.5 border-t border-border pt-3 text-xs">
                <div className="flex justify-between text-secondary">
                  <span>Subtotal</span>
                  <CurrencyDisplay amount={subtotal} />
                </div>
                {(itemDiscountSum + couponDiscount + cartDiscount) > 0 && (
                  <div className="flex justify-between text-status-success">
                    <span>Total Discount</span>
                    <span>-<CurrencyDisplay amount={itemDiscountSum + couponDiscount + cartDiscount} /></span>
                  </div>
                )}
                <div className="flex justify-between text-base font-semibold text-primary pt-1 border-t border-border">
                  <span>Payable Total</span>
                  <CurrencyDisplay amount={grandTotal} />
                </div>
              </div>

              <Button
                className="w-full"
                size="lg"
                disabled={cart.length === 0}
                loading={submitting}
                onClick={completeSale}
              >
                <CheckCircle2 className="h-4 w-4" />
                Complete Sale ({formatPrice(grandTotal)})
              </Button>
            </div>
          </div>
        </div>
      </div>

      {/* Variant Picker Modal */}
      <Modal
        open={Boolean(pickerProduct)}
        onClose={() => setPickerProduct(null)}
        title={pickerProduct?.title}
        description="Select a variant to add to the register."
        size="md"
      >
        <div className="space-y-2">
          {pickerProduct?.variants.map((v) => (
            <button
              key={v.id}
              type="button"
              disabled={v.stock <= 0}
              onClick={() => addVariantToCart(pickerProduct, v)}
              className="flex w-full items-center justify-between rounded-md border border-border bg-surface p-3 text-left hover:border-accent disabled:opacity-45"
            >
              <div>
                <p className="text-xs font-semibold text-primary">{v.name}</p>
                <p className="font-mono text-[11px] text-muted">
                  SKU: {v.sku} {v.color ? `• ${v.color}` : ""} {v.connectorType ? `• ${v.connectorType}` : ""} {v.capacity ? `• ${v.capacity}` : ""}
                </p>
              </div>
              <div className="text-right">
                <div className="text-sm font-semibold text-primary">
                  <CurrencyDisplay amount={v.price} />
                </div>
                <Badge variant={v.stock > 0 ? "success" : "danger"}>{v.stock} left</Badge>
              </div>
            </button>
          ))}
        </div>
      </Modal>

      {/* Printable Thermal 80mm / A4 Receipt Modal */}
      <Modal
        open={Boolean(receiptOrder)}
        onClose={() => setReceiptOrder(null)}
        title="Sale Completed — Receipt & Invoice"
        size="lg"
        footer={
          <>
            <div className="mr-auto flex items-center gap-1.5">
              <Button
                variant={receiptFormat === "THERMAL" ? "primary" : "outline"}
                size="sm"
                onClick={() => setReceiptFormat("THERMAL")}
              >
                80mm Thermal
              </Button>
              <Button
                variant={receiptFormat === "A4" ? "primary" : "outline"}
                size="sm"
                onClick={() => setReceiptFormat("A4")}
              >
                A4 Invoice
              </Button>
            </div>
            <Button variant="outline" size="sm" onClick={() => setReceiptOrder(null)}>
              Close
            </Button>
            <Button size="sm" onClick={() => window.print()}>
              <Printer className="h-3.5 w-3.5" />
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
              <div className="text-sm font-bold uppercase">{config.branding.storeName}</div>
              <div>{config.contacts.address}</div>
              <div>Tel: {config.contacts.phone}</div>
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
    </CrudPageShell>
  );
}
