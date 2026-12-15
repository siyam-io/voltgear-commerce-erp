"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  TrendingUp,
  ShoppingBag,
  AlertTriangle,
  Zap,
  ArrowUpRight,
  PackagePlus,
} from "lucide-react";
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from "recharts";
import { CrudPageShell } from "@/components/shared/CrudPageShell";
import { CurrencyDisplay } from "@/components/shared/CurrencyDisplay";
import { StockAdjustModal, StockAdjustTarget } from "@/components/shared/StockAdjustModal";
import { StatMetric, Badge, Button, Skeleton } from "@/components/ui";
import { formatDateTime } from "@/lib/utils";

interface DashboardData {
  kpis: {
    todayRevenue: number;
    todayOrders: number;
    netOrders14d: number;
    lowStockCount: number;
    activeFlashDeals: number;
  };
  chart: Array<{ date: string; revenue: number; orders: number }>;
  recentOrders: Array<{
    id: string;
    orderNumber: string;
    source: string;
    customerName: string;
    customerPhone: string;
    grandTotal: number;
    status: string;
    paymentStatus: string;
    paymentMethod: string;
    createdAt: string;
  }>;
  lowStock: Array<{
    variantId: string;
    sku: string;
    variantName: string;
    productTitle: string;
    stock: number;
    lowStockThreshold: number;
  }>;
  topSelling: Array<{
    productId: string;
    productTitle: string;
    unitsSold: number;
    revenue: number;
  }>;
}

const statusVariant = (s: string) => {
  if (s === "DELIVERED" || s === "PAID") return "success" as const;
  if (s === "CANCELLED" || s === "RETURNED") return "danger" as const;
  if (s === "SHIPPED" || s === "CONFIRMED") return "info" as const;
  return "warning" as const;
};

export default function AdminDashboardPage() {
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [restockTarget, setRestockTarget] = useState<StockAdjustTarget | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/dashboard", { cache: "no-store" });
      if (res.ok) {
        setData(await res.json());
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  return (
    <CrudPageShell
      title="Operations Dashboard"
      description="Real-time commerce telemetry, inventory health, and order throughput."
      actions={
        <>
          <Link href="/admin/pos">
            <Button size="sm">Open POS Terminal</Button>
          </Link>
          <Link href="/admin/products">
            <Button variant="outline" size="sm">
              Manage Catalog
            </Button>
          </Link>
        </>
      }
    >
      {loading || !data ? (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-24 w-full" />
          ))}
        </div>
      ) : (
        <>
          {/* KPI Strip */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <StatMetric
              label="Today's Revenue"
              value={<CurrencyDisplay amount={data.kpis.todayRevenue} />}
              delta={`${data.kpis.todayOrders} orders today`}
              deltaType="positive"
              icon={<TrendingUp className="h-4 w-4" />}
            />
            <StatMetric
              label="Net Orders (14d)"
              value={data.kpis.netOrders14d}
              delta="Storefront + POS"
              icon={<ShoppingBag className="h-4 w-4" />}
            />
            <StatMetric
              label="Low-Stock SKUs"
              value={data.kpis.lowStockCount}
              delta={data.kpis.lowStockCount > 0 ? "Action needed" : "Healthy"}
              deltaType={data.kpis.lowStockCount > 0 ? "negative" : "positive"}
              icon={<AlertTriangle className="h-4 w-4" />}
            />
            <StatMetric
              label="Active Flash Deals"
              value={data.kpis.activeFlashDeals}
              delta="Live campaigns"
              icon={<Zap className="h-4 w-4" />}
            />
          </div>

          {/* Chart + Low Stock Panel */}
          <div className="grid grid-cols-1 gap-5 xl:grid-cols-3">
            <div className="rounded-lg border border-border bg-surface p-4 shadow-xs xl:col-span-2">
              <div className="mb-4 flex items-center justify-between">
                <div>
                  <h2 className="text-sm font-semibold text-primary">14-Day Revenue Trend</h2>
                  <p className="text-xs text-muted">Combined storefront and POS counter sales</p>
                </div>
              </div>
              <div className="h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={data.chart} margin={{ top: 4, right: 8, left: 0, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="var(--border-default)" />
                    <XAxis dataKey="date" tick={{ fontSize: 11, fill: "var(--text-muted)" }} />
                    <YAxis tick={{ fontSize: 11, fill: "var(--text-muted)" }} width={56} />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: "var(--bg-surface)",
                        border: "1px solid var(--border-strong)",
                        borderRadius: "6px",
                        fontSize: "12px",
                      }}
                    />
                    <Area
                      type="monotone"
                      dataKey="revenue"
                      stroke="var(--accent-secondary)"
                      fill="var(--accent-secondary)"
                      fillOpacity={0.14}
                      strokeWidth={2}
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="rounded-lg border border-border bg-surface p-4 shadow-xs flex flex-col">
              <div className="mb-3 flex items-center justify-between">
                <div>
                  <h2 className="text-sm font-semibold text-primary">Low-Stock Quick Restock</h2>
                  <p className="text-xs text-muted">SKUs at or below threshold</p>
                </div>
                <Badge variant={data.lowStock.length > 0 ? "danger" : "success"}>
                  {data.lowStock.length}
                </Badge>
              </div>

              {data.lowStock.length === 0 ? (
                <div className="flex flex-1 items-center justify-center py-8 text-xs text-muted">
                  All variants are above low-stock thresholds.
                </div>
              ) : (
                <div className="divide-y divide-border overflow-y-auto max-h-64">
                  {data.lowStock.map((item) => (
                    <div
                      key={item.variantId}
                      className="flex items-center justify-between gap-2 py-2.5"
                    >
                      <div className="min-w-0">
                        <p className="truncate text-xs font-medium text-primary">
                          {item.productTitle}
                        </p>
                        <p className="truncate font-mono text-[11px] text-muted">
                          {item.sku} • {item.stock} / {item.lowStockThreshold}
                        </p>
                      </div>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() =>
                          setRestockTarget({
                            variantId: item.variantId,
                            productTitle: item.productTitle,
                            variantName: item.variantName,
                            sku: item.sku,
                            currentStock: item.stock,
                          })
                        }
                      >
                        <PackagePlus className="h-3.5 w-3.5" />
                        Restock
                      </Button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Recent Orders + Top Selling */}
          <div className="grid grid-cols-1 gap-5 xl:grid-cols-3">
            <div className="rounded-lg border border-border bg-surface shadow-xs overflow-hidden xl:col-span-2">
              <div className="flex items-center justify-between border-b border-border px-4 py-3">
                <h2 className="text-sm font-semibold text-primary">Recent Orders</h2>
                <Link
                  href="/admin/orders"
                  className="inline-flex items-center gap-1 text-xs font-medium text-secondary hover:text-primary"
                >
                  View all <ArrowUpRight className="h-3.5 w-3.5" />
                </Link>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-border bg-subtle/60 text-[10px] uppercase tracking-wider text-muted">
                      <th className="px-4 py-2">Order</th>
                      <th className="px-4 py-2">Customer</th>
                      <th className="px-4 py-2">Channel</th>
                      <th className="px-4 py-2">Status</th>
                      <th className="px-4 py-2 text-right">Total</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {data.recentOrders.map((ord) => (
                      <tr key={ord.id} className="hover:bg-subtle/40">
                        <td className="px-4 py-2.5 font-mono font-medium text-primary">
                          <div>{ord.orderNumber}</div>
                          <div className="text-[10px] font-sans text-muted">
                            {formatDateTime(ord.createdAt)}
                          </div>
                        </td>
                        <td className="px-4 py-2.5">
                          <div className="font-medium text-primary">{ord.customerName}</div>
                          <div className="text-[11px] text-muted">{ord.customerPhone}</div>
                        </td>
                        <td className="px-4 py-2.5">
                          <Badge variant="neutral">{ord.source}</Badge>
                        </td>
                        <td className="px-4 py-2.5">
                          <Badge variant={statusVariant(ord.status)}>{ord.status}</Badge>
                        </td>
                        <td className="px-4 py-2.5 text-right font-semibold text-primary">
                          <CurrencyDisplay amount={ord.grandTotal} />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="rounded-lg border border-border bg-surface p-4 shadow-xs">
              <h2 className="text-sm font-semibold text-primary">Top Selling Accessories</h2>
              <p className="mb-3 text-xs text-muted">Ranked by units sold</p>
              <div className="divide-y divide-border">
                {data.topSelling.map((item, idx) => (
                  <div key={item.productId} className="flex items-center justify-between gap-3 py-2.5">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span className="font-mono text-xs text-muted w-4">{idx + 1}.</span>
                      <span className="truncate text-xs font-medium text-primary">
                        {item.productTitle}
                      </span>
                    </div>
                    <div className="text-right shrink-0">
                      <div className="text-xs font-semibold text-primary tabular-nums">
                        <CurrencyDisplay amount={item.revenue} />
                      </div>
                      <div className="text-[10px] text-muted tabular-nums">
                        {item.unitsSold} units
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </>
      )}

      <StockAdjustModal
        target={restockTarget}
        onClose={() => setRestockTarget(null)}
        onSuccess={load}
      />
    </CrudPageShell>
  );
}
