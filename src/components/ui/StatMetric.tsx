import React from "react";
import { cn } from "@/lib/utils";

export interface StatMetricProps {
  label: string;
  value: React.ReactNode;
  delta?: string;
  deltaType?: "positive" | "negative" | "neutral";
  icon?: React.ReactNode;
  className?: string;
}

export function StatMetric({
  label,
  value,
  delta,
  deltaType = "neutral",
  icon,
  className,
}: StatMetricProps) {
  return (
    <div
      className={cn(
        "rounded-lg border border-border bg-surface p-4 shadow-xs transition-colors",
        className
      )}
    >
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-medium text-muted uppercase tracking-wider">{label}</span>
        {icon && <span className="text-muted">{icon}</span>}
      </div>
      <div className="mt-2 flex items-baseline justify-between gap-2">
        <div className="text-2xl font-semibold tracking-tight text-primary tabular-nums">
          {value}
        </div>
        {delta && (
          <span
            className={cn(
              "text-xs font-medium tabular-nums",
              deltaType === "positive" && "text-status-success",
              deltaType === "negative" && "text-status-danger",
              deltaType === "neutral" && "text-muted"
            )}
          >
            {delta}
          </span>
        )}
      </div>
    </div>
  );
}
