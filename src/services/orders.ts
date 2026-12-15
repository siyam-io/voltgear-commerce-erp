import { OrderSource, OrderStatus, PaymentMethod, PaymentStatus } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { generateOrderNumber, roundMoney } from "@/lib/utils";
import { dispatchOrderNotification } from "@/lib/notifications";

export interface CouponValidationResult {
  valid: boolean;
  discount: number;
  code?: string;
  message?: string;
}

export async function validateCoupon(code: string, subtotal: number): Promise<CouponValidationResult> {
  const normalized = code.trim().toUpperCase();
  if (!normalized) return { valid: false, discount: 0, message: "Enter a coupon code" };

  const coupon = await prisma.coupon.findUnique({ where: { code: normalized } });
  if (!coupon || !coupon.isActive) {
    return { valid: false, discount: 0, message: "Coupon code is invalid or inactive" };
  }

  const now = new Date();
  if (coupon.startAt && now < coupon.startAt) {
    return { valid: false, discount: 0, message: "Coupon is not active yet" };
  }
  if (coupon.endAt && now > coupon.endAt) {
    return { valid: false, discount: 0, message: "Coupon has expired" };
  }
  if (coupon.usageLimit !== null && coupon.usedCount >= coupon.usageLimit) {
    return { valid: false, discount: 0, message: "Coupon usage limit has been reached" };
  }
  if (subtotal < coupon.minSpend) {
    return {
      valid: false,
      discount: 0,
      message: `Minimum order subtotal of ${coupon.minSpend} required`,
    };
  }

  let discount =
    coupon.type === "PERCENTAGE" ? (subtotal * coupon.value) / 100 : coupon.value;

  if (coupon.maxDiscount !== null && discount > coupon.maxDiscount) {
    discount = coupon.maxDiscount;
  }
  discount = Math.min(roundMoney(discount), subtotal);

  return {
    valid: true,
    discount,
    code: coupon.code,
    message: `Coupon ${coupon.code} applied`,
  };
}

export interface CreateOrderItemInput {
  variantId: string;
  quantity: number;
  itemDiscount?: number;
}

export interface CreateOrderInput {
  source: OrderSource;
  customerId?: string | null;
  customerName: string;
  customerEmail?: string | null;
  customerPhone: string;
  shippingAddress: string;
  shippingCity?: string;
  shippingMethodId?: string | null;
  paymentMethod: PaymentMethod;
  paymentStatus?: PaymentStatus;
  paymentReference?: string | null;
  couponCode?: string | null;
  cartDiscount?: number;
  notes?: string | null;
  cashierId?: string | null;
  actorName?: string;
  items: CreateOrderItemInput[];
}

export async function createOrderAtomic(input: CreateOrderInput) {
  if (!input.items.length) {
    throw new Error("Order must contain at least one item");
  }

  const orderNumber = generateOrderNumber(input.source === "POS" ? "POS" : "VG");
  const now = new Date();

  const order = await prisma.$transaction(
    async (tx) => {
      // Load variants, shipping method, and coupon in parallel to minimize Neon round-trips
      const variantIds = input.items.map((i) => i.variantId);
      const [variants, shippingMethod, coupon] = await Promise.all([
        tx.productVariant.findMany({
          where: { id: { in: variantIds } },
          include: {
            product: {
              include: {
                flashSaleItems: {
                  where: {
                    flashSale: {
                      isActive: true,
                      startAt: { lte: now },
                      endAt: { gte: now },
                    },
                  },
                },
              },
            },
          },
        }),
        input.source === "STOREFRONT" && input.shippingMethodId
          ? tx.shippingMethod.findUnique({ where: { id: input.shippingMethodId } })
          : Promise.resolve(null),
        input.couponCode && input.couponCode.trim()
          ? tx.coupon.findUnique({
              where: { code: input.couponCode.trim().toUpperCase() },
            })
          : Promise.resolve(null),
      ]);

      const variantMap = new Map(variants.map((v) => [v.id, v]));

    let subtotal = 0;
    let taxTotal = 0;
    let itemDiscountTotal = 0;

    const preparedItems: Array<{
      productId: string;
      variantId: string;
      productTitle: string;
      variantName: string;
      sku: string;
      image: string | null;
      unitPrice: number;
      quantity: number;
      discount: number;
      lineTotal: number;
      flashSaleItemId?: string;
    }> = [];

    for (const reqItem of input.items) {
      const variant = variantMap.get(reqItem.variantId);
      if (!variant) {
        throw new Error(`Selected product variant not found`);
      }
      if (reqItem.quantity <= 0) {
        throw new Error(`Invalid quantity for ${variant.product.title}`);
      }
      if (variant.stock < reqItem.quantity) {
        throw new Error(
          `Insufficient stock for ${variant.product.title} (${variant.name}). Available: ${variant.stock}`
        );
      }

      // Check active flash sale
      const activeFlash = variant.product.flashSaleItems.find(
        (fi) => fi.soldCount + reqItem.quantity <= fi.stockCap && (!fi.variantId || fi.variantId === variant.id)
      );

      const unitPrice = activeFlash ? activeFlash.flashPrice : variant.price;
      const itemDisc = roundMoney(Math.max(0, reqItem.itemDiscount ?? 0));
      const rawLine = roundMoney(unitPrice * reqItem.quantity);
      const lineTotal = Math.max(0, roundMoney(rawLine - itemDisc));
      const lineTax = roundMoney((lineTotal * (variant.product.taxRate ?? 0)) / 100);

      subtotal = roundMoney(subtotal + rawLine);
      itemDiscountTotal = roundMoney(itemDiscountTotal + itemDisc);
      taxTotal = roundMoney(taxTotal + lineTax);

      preparedItems.push({
        productId: variant.productId,
        variantId: variant.id,
        productTitle: variant.product.title,
        variantName: variant.name,
        sku: variant.sku,
        image: variant.image || variant.product.images[0] || null,
        unitPrice,
        quantity: reqItem.quantity,
        discount: itemDisc,
        lineTotal,
        flashSaleItemId: activeFlash?.id,
      });
    }

    // Shipping calculation (already fetched in parallel)
    let shippingMethodName = input.source === "POS" ? "In-Store Counter Pickup" : "Standard Delivery";
    let shippingFee = 0;
    if (shippingMethod && shippingMethod.isActive) {
      shippingMethodName = shippingMethod.name;
      shippingFee =
        shippingMethod.freeThreshold !== null && subtotal >= shippingMethod.freeThreshold
          ? 0
          : shippingMethod.baseFee;
    }

    // Coupon discount (already fetched in parallel)
    let couponDiscount = 0;
    let appliedCouponCode: string | null = null;
    let couponIdToIncrement: string | null = null;
    if (coupon && coupon.isActive) {
      const withinDates =
        (!coupon.startAt || now >= coupon.startAt) &&
        (!coupon.endAt || now <= coupon.endAt);
      const withinLimit = coupon.usageLimit === null || coupon.usedCount < coupon.usageLimit;
      if (withinDates && withinLimit && subtotal >= coupon.minSpend) {
        let calc =
          coupon.type === "PERCENTAGE" ? (subtotal * coupon.value) / 100 : coupon.value;
        if (coupon.maxDiscount !== null && calc > coupon.maxDiscount) {
          calc = coupon.maxDiscount;
        }
        couponDiscount = Math.min(roundMoney(calc), subtotal);
        appliedCouponCode = coupon.code;
        couponIdToIncrement = coupon.id;
      }
    }

    const extraCartDiscount = roundMoney(Math.max(0, input.cartDiscount ?? 0));
    const discountTotal = roundMoney(itemDiscountTotal + couponDiscount + extraCartDiscount);
    const grandTotal = Math.max(0, roundMoney(subtotal - discountTotal + taxTotal + shippingFee));

    const initialStatus: OrderStatus =
      input.source === "POS" ? "DELIVERED" : input.paymentStatus === "PAID" ? "CONFIRMED" : "PENDING";
    const initialPaymentStatus: PaymentStatus =
      input.paymentStatus ?? (input.source === "POS" ? "PAID" : "UNPAID");

    const createdOrder = await tx.order.create({
      data: {
        orderNumber,
        source: input.source,
        customerId: input.customerId ?? null,
        customerName: input.customerName,
        customerEmail: input.customerEmail ?? null,
        customerPhone: input.customerPhone,
        shippingAddress: input.shippingAddress,
        shippingCity: input.shippingCity ?? "Dhaka",
        shippingMethodId: input.shippingMethodId ?? null,
        shippingMethodName,
        shippingFee,
        subtotal,
        discountTotal,
        taxTotal,
        grandTotal,
        couponCode: appliedCouponCode,
        status: initialStatus,
        paymentMethod: input.paymentMethod,
        paymentStatus: initialPaymentStatus,
        paymentReference: input.paymentReference ?? null,
        notes: input.notes ?? null,
        cashierId: input.cashierId ?? null,
        items: {
          create: preparedItems.map((pi) => ({
            productId: pi.productId,
            variantId: pi.variantId,
            productTitle: pi.productTitle,
            variantName: pi.variantName,
            sku: pi.sku,
            image: pi.image,
            unitPrice: pi.unitPrice,
            quantity: pi.quantity,
            discount: pi.discount,
            lineTotal: pi.lineTotal,
          })),
        },
        statusHistory: {
          create: {
            toStatus: initialStatus,
            note: input.source === "POS" ? "POS counter sale completed" : "Order placed via storefront",
            actorName: input.actorName ?? input.customerName,
          },
        },
      },
      include: {
        items: true,
        statusHistory: true,
      },
    });

    // Deduct stock atomically, log to StockLedger, update coupon & flash sale in parallel
    const postCreateOps: Promise<unknown>[] = [];

    if (couponIdToIncrement) {
      postCreateOps.push(
        tx.coupon.update({
          where: { id: couponIdToIncrement },
          data: { usedCount: { increment: 1 } },
        })
      );
    }

    for (const pi of preparedItems) {
      const prevStock = variantMap.get(pi.variantId)!.stock;
      const newStock = prevStock - pi.quantity;
      postCreateOps.push(
        tx.productVariant.update({
          where: { id: pi.variantId },
          data: { stock: newStock },
        })
      );
      postCreateOps.push(
        tx.stockLedger.create({
          data: {
            variantId: pi.variantId,
            productId: pi.productId,
            type: "STOCK_OUT",
            quantityChange: -pi.quantity,
            previousStock: prevStock,
            newStock,
            reason: input.source === "POS" ? `POS Sale ${orderNumber}` : `Storefront Order ${orderNumber}`,
            referenceId: createdOrder.id,
            actorId: input.cashierId ?? input.customerId ?? null,
            actorName: input.actorName ?? input.customerName,
          },
        })
      );

      if (pi.flashSaleItemId) {
        postCreateOps.push(
          tx.flashSaleItem.update({
            where: { id: pi.flashSaleItemId },
            data: { soldCount: { increment: pi.quantity } },
          })
        );
      }
    }

    await Promise.all(postCreateOps);

    return createdOrder;
  }, { maxWait: 10000, timeout: 30000 });

  // Fire-and-forget order confirmation notification
  void dispatchOrderNotification(
    "order_placed",
    { email: order.customerEmail, phone: order.customerPhone },
    {
      orderNumber: order.orderNumber,
      customerName: order.customerName,
      grandTotal: order.grandTotal,
      status: order.status,
    }
  );

  return order;
}
