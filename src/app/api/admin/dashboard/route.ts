import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requirePermission } from "@/lib/rbac";

export const dynamic = "force-dynamic";

export async function GET() {
  const auth = await requirePermission("dashboard", "read");
  if ("error" in auth) return auth.error;

  const now = new Date();
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const fourteenDaysAgo = new Date(startOfToday.getTime() - 13 * 86400000);

  const [
    todayOrders,
    allRecentOrders,
    lowStockVariants,
    activeFlashCount,
    topItems,
    recentOrdersList,
  ] = await Promise.all([
    prisma.order.findMany({
      where: {
        createdAt: { gte: startOfToday },
        status: { notIn: ["CANCELLED", "RETURNED"] },
      },
      select: { grandTotal: true },
    }),
    prisma.order.findMany({
      where: {
        createdAt: { gte: fourteenDaysAgo },
        status: { notIn: ["CANCELLED", "RETURNED"] },
      },
      select: { createdAt: true, grandTotal: true },
    }),
    prisma.productVariant.findMany({
      where: { isActive: true },
      include: { product: { select: { title: true, slug: true } } },
      orderBy: { stock: "asc" },
      take: 50,
    }),
    prisma.flashSale.count({
      where: { isActive: true, startAt: { lte: now }, endAt: { gte: now } },
    }),
    prisma.orderItem.groupBy({
      by: ["productId", "productTitle"],
      _sum: { quantity: true, lineTotal: true },
      orderBy: { _sum: { quantity: "desc" } },
      take: 6,
    }),
    prisma.order.findMany({
      orderBy: { createdAt: "desc" },
      take: 8,
      select: {
        id: true,
        orderNumber: true,
        source: true,
        customerName: true,
        customerPhone: true,
        grandTotal: true,
        status: true,
        paymentStatus: true,
        paymentMethod: true,
        createdAt: true,
      },
    }),
  ]);

  const lowStock = lowStockVariants
    .filter((v) => v.stock <= v.lowStockThreshold)
    .slice(0, 10)
    .map((v) => ({
      variantId: v.id,
      sku: v.sku,
      variantName: v.name,
      productTitle: v.product.title,
      stock: v.stock,
      lowStockThreshold: v.lowStockThreshold,
    }));

  const todayRevenue = todayOrders.reduce((sum, o) => sum + o.grandTotal, 0);
  const netOrders14d = allRecentOrders.length;

  // Build 14-day chart series
  const chartMap = new Map<string, { date: string; revenue: number; orders: number }>();
  for (let i = 13; i >= 0; i--) {
    const d = new Date(startOfToday.getTime() - i * 86400000);
    const key = d.toISOString().slice(0, 10);
    const label = d.toLocaleDateString("en-GB", { day: "2-digit", month: "short" });
    chartMap.set(key, { date: label, revenue: 0, orders: 0 });
  }
  for (const o of allRecentOrders) {
    const key = o.createdAt.toISOString().slice(0, 10);
    const entry = chartMap.get(key);
    if (entry) {
      entry.revenue = Math.round(entry.revenue + o.grandTotal);
      entry.orders += 1;
    }
  }

  return NextResponse.json({
    kpis: {
      todayRevenue,
      todayOrders: todayOrders.length,
      netOrders14d,
      lowStockCount: lowStock.length,
      activeFlashDeals: activeFlashCount,
    },
    chart: Array.from(chartMap.values()),
    recentOrders: recentOrdersList,
    lowStock,
    topSelling: topItems.map((t) => ({
      productId: t.productId,
      productTitle: t.productTitle,
      unitsSold: t._sum.quantity ?? 0,
      revenue: t._sum.lineTotal ?? 0,
    })),
  });
}
