import { Prisma, StockMovementType } from "@prisma/client";
import { prisma } from "@/lib/prisma";

export interface StockAdjustmentInput {
  variantId: string;
  type: StockMovementType;
  quantity: number; // positive integer; sign applied based on type (except ADJUSTMENT which can be +/-)
  reason: string;
  referenceId?: string | null;
  actorId?: string | null;
  actorName: string;
}

export async function adjustVariantStockTx(
  tx: Prisma.TransactionClient,
  input: StockAdjustmentInput
) {
  const variant = await tx.productVariant.findUnique({
    where: { id: input.variantId },
    select: { id: true, productId: true, stock: true, name: true, sku: true },
  });

  if (!variant) {
    throw new Error(`Variant not found: ${input.variantId}`);
  }

  let delta = input.quantity;
  if (input.type === "STOCK_IN" || input.type === "RETURN") {
    delta = Math.abs(input.quantity);
  } else if (input.type === "STOCK_OUT") {
    delta = -Math.abs(input.quantity);
  }

  const newStock = variant.stock + delta;
  if (newStock < 0) {
    throw new Error(`Insufficient stock for SKU ${variant.sku}. Available: ${variant.stock}`);
  }

  const updated = await tx.productVariant.update({
    where: { id: variant.id },
    data: { stock: newStock },
  });

  const ledger = await tx.stockLedger.create({
    data: {
      variantId: variant.id,
      productId: variant.productId,
      type: input.type,
      quantityChange: delta,
      previousStock: variant.stock,
      newStock,
      reason: input.reason,
      referenceId: input.referenceId ?? null,
      actorId: input.actorId ?? null,
      actorName: input.actorName,
    },
  });

  return { variant: updated, ledger };
}

export async function adjustVariantStock(input: StockAdjustmentInput) {
  return prisma.$transaction((tx) => adjustVariantStockTx(tx, input), {
    maxWait: 10000,
    timeout: 20000,
  });
}
