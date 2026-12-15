"use client";

import React from "react";
import { useSite } from "@/components/shared/SiteProvider";
import { cn } from "@/lib/utils";

export function CurrencyDisplay({
  amount,
  className,
  strikethrough = false,
}: {
  amount: number | string | null | undefined;
  className?: string;
  strikethrough?: boolean;
}) {
  const { formatPrice } = useSite();
  return (
    <span
      className={cn(
        "tabular-nums",
        strikethrough && "line-through text-muted font-normal",
        className
      )}
    >
      {formatPrice(amount)}
    </span>
  );
}
