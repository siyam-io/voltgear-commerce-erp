import React from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { CheckCircle2, Truck } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { CurrencyDisplay } from "@/components/shared/CurrencyDisplay";
import { Badge, Button } from "@/components/ui";
import { formatDateTime } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function OrderSuccessPage({
  params,
}: {
  params: Promise<{ orderNumber: string }>;
}) {
  const { orderNumber } = await params;
  const order = await prisma.order.findUnique({
    where: { orderNumber: decodeURIComponent(orderNumber) },
    include: { items: true },
  });

  if (!order) notFound();

  return (
    <div className="mx-auto max-w-2xl px-4 py-12">
      <div className="rounded-lg border border-border bg-surface p-6 sm:p-8 space-y-6">
        <div className="flex items-start gap-3">
          <CheckCircle2 className="h-7 w-7 text-status-success shrink-0 mt-0.5" />
          <div>
            <h1 className="text-xl font-bold text-primary">Order Confirmed</h1>
            <p className="mt-1 text-xs text-secondary">
              Thank you, {order.customerName}. Your order has been recorded and inventory is reserved.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3 rounded-md border border-border bg-subtle/40 p-4 text-xs sm:grid-cols-4">
          <div>
            <span className="block text-muted">Order Number</span>
            <span className="font-mono font-semibold text-primary">{order.orderNumber}</span>
          </div>
          <div>
            <span className="block text-muted">Date</span>
            <span className="font-medium text-primary">{formatDateTime(order.createdAt)}</span>
          </div>
          <div>
            <span className="block text-muted">Payment</span>
            <Badge variant={order.paymentStatus === "PAID" ? "success" : "warning"}>
              {order.paymentMethod} • {order.paymentStatus}
            </Badge>
          </div>
          <div>
            <span className="block text-muted">Total</span>
            <span className="font-bold text-primary">
              <CurrencyDisplay amount={order.grandTotal} />
            </span>
          </div>
        </div>

        <div className="divide-y divide-border border-y border-border">
          {order.items.map((it) => (
            <div key={it.id} className="flex items-center justify-between py-3 text-xs">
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

        <div className="flex flex-wrap items-center justify-between gap-3">
          <Link href={`/track-order?orderNumber=${encodeURIComponent(order.orderNumber)}`}>
            <Button variant="outline" size="sm">
              <Truck className="h-4 w-4" />
              Track This Order
            </Button>
          </Link>
          <Link href="/products">
            <Button size="sm">Continue Shopping</Button>
          </Link>
        </div>
      </div>
    </div>
  );
}
