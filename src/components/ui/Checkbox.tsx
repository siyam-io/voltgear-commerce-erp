"use client";

import React from "react";
import { cn } from "@/lib/utils";

export interface CheckboxProps extends Omit<React.InputHTMLAttributes<HTMLInputElement>, "type"> {
  label?: string;
  description?: string;
}

export const Checkbox = React.forwardRef<HTMLInputElement, CheckboxProps>(
  ({ className, label, description, id, ...props }, ref) => {
    const checkId = id || (label ? `chk-${label.toLowerCase().replace(/\s+/g, "-")}` : undefined);
    return (
      <label
        htmlFor={checkId}
        className={cn("inline-flex items-start gap-2.5 cursor-pointer select-none", className)}
      >
        <input
          ref={ref}
          id={checkId}
          type="checkbox"
          className="mt-0.5 h-4 w-4 rounded-sm border border-border-strong accent-accent cursor-pointer"
          {...props}
        />
        {(label || description) && (
          <span className="flex flex-col">
            {label && <span className="text-sm font-medium text-primary leading-tight">{label}</span>}
            {description && <span className="text-xs text-muted mt-0.5">{description}</span>}
          </span>
        )}
      </label>
    );
  }
);
Checkbox.displayName = "Checkbox";
