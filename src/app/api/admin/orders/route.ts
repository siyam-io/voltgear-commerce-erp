import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requirePermission } from "@/lib/rbac";

export async function GET(req: NextRequest) {
  const auth = await requirePermission("orders", "read");
  if ("error" in auth) return auth.error;

  const { searchParams } = new URL(req.url);
  const status = searchParams.get("status");
  const paymentStatus = searchParams.get("paymentStatus");

  const orders = await prisma.order.findMany({
    where: {
      ...(status && status !== "ALL" ? { status: status as never } : {}),
      ...(paymentStatus && paymentStatus !== "ALL" ? { paymentStatus: paymentStatus as never } : {}),
    },
    orderBy: { createdAt: "desc" },
    include: {
      items: true,
      statusHistory: { orderBy: { createdAt: "desc" } },
    },
  });

  return NextResponse.json({ orders });
}
