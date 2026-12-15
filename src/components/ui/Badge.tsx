import React from "react";
import { cn } from "@/lib/utils";

export type BadgeVariant = "neutral" | "success" | "warning" | "danger" | "info" | "accent";

export interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  variant?: BadgeVariant;
}

const variantMap: Record<BadgeVariant, string> = {
  neutral: "bg-subtle text-secondary border-border",
  success: "bg-status-success-bg text-status-success border-status-success/20",
  warning: "bg-status-warning-bg text-status-warning border-status-warning/20",
  danger: "bg-status-danger-bg text-status-danger border-status-danger/20",
  info: "bg-status-info-bg text-status-info border-status-info/20",
  accent: "bg-accent text-accent-foreground border-transparent",
};

export function Badge({ className, variant = "neutral", ...props }: BadgeProps) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-sm border px-2 py-0.5 text-[11px] font-medium tracking-wide whitespace-nowrap",
        variantMap[variant],
        className
      )}
      {...props}
    />
  );
}
