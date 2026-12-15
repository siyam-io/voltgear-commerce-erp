import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { PaymentMethod } from "@prisma/client";
import { getCurrentUser } from "@/lib/auth";
import { getSiteSettings } from "@/lib/settings";
import { createOrderAtomic } from "@/services/orders";

const checkoutSchema = z.object({
  customerName: z.string().min(2),
  customerPhone: z.string().min(6),
  customerEmail: z.string().email().optional().or(z.literal("")),
  shippingAddress: z.string().min(5),
  shippingCity: z.string().min(2).default("Dhaka"),
  shippingMethodId: z.string().optional().nullable(),
  paymentMethod: z.nativeEnum(PaymentMethod).default("COD"),
  couponCode: z.string().optional().nullable(),
  notes: z.string().optional().nullable(),
  items: z
    .array(
      z.object({
        variantId: z.string().min(1),
        quantity: z.number().int().min(1),
      })
    )
    .min(1),
});

export async function POST(req: NextRequest) {
  try {
    const [user, settings] = await Promise.all([getCurrentUser(), getSiteSettings()]);
    if (!user && !settings.auth.allowGuestCheckout) {
      return NextResponse.json(
        { error: "Please sign in to place an order. Guest checkout is disabled." },
        { status: 401 }
      );
    }

    const body = await req.json();
    const parsed = checkoutSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid checkout details" },
        { status: 400 }
      );
    }

    const d = parsed.data;
    const isSslSandboxPaid = d.paymentMethod === "SSLCOMMERZ" && settings.payments.sslcommerzSandbox;

    const order = await createOrderAtomic({
      source: "STOREFRONT",
      customerId: user?.id ?? null,
      customerName: d.customerName.trim(),
      customerPhone: d.customerPhone.trim(),
      customerEmail: d.customerEmail || user?.email || null,
      shippingAddress: d.shippingAddress.trim(),
      shippingCity: d.shippingCity.trim(),
      shippingMethodId: d.shippingMethodId || null,
      paymentMethod: d.paymentMethod,
      paymentStatus: isSslSandboxPaid ? "PAID" : "UNPAID",
      paymentReference: isSslSandboxPaid ? `SSLCZ-SANDBOX-${Date.now()}` : null,
      couponCode: d.couponCode || null,
      notes: d.notes || null,
      actorName: user?.name || d.customerName.trim(),
      items: d.items,
    });

    return NextResponse.json({ order }, { status: 201 });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Order placement failed" },
      { status: 400 }
    );
  }
}
