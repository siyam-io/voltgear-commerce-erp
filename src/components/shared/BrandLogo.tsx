"use client";

import React from "react";
import { useSite } from "@/components/shared/SiteProvider";
import { cn } from "@/lib/utils";

export function BrandIcon({ className = "h-8 w-8" }: { className?: string }) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 64 64"
      fill="none"
      className={cn("shrink-0", className)}
      aria-hidden="true"
    >
      <rect
        x="2"
        y="2"
        width="60"
        height="60"
        rx="14"
        className="fill-[#111827] dark:fill-[#21252e]"
        stroke="currentColor"
        strokeOpacity="0.15"
        strokeWidth="2"
      />
      <rect
        x="9"
        y="9"
        width="46"
        height="46"
        rx="9"
        className="fill-[#1e2430] dark:fill-[#191c22]"
        stroke="currentColor"
        strokeOpacity="0.22"
        strokeWidth="1.5"
      />
      <path
        d="M35.5 14L20 34.5H31L28.5 50L44 29.5H33L35.5 14Z"
        style={{ fill: "var(--accent-secondary)" }}
      />
      <circle cx="48" cy="16" r="2.5" className="fill-[#eceff4]" />
    </svg>
  );
}

export interface BrandLogoProps {
  subtitle?: string;
  size?: "sm" | "md" | "lg";
  iconOnly?: boolean;
  className?: string;
}

export function BrandLogo({
  subtitle,
  size = "md",
  iconOnly = false,
  className,
}: BrandLogoProps) {
  const { config, theme } = useSite();
  const customLogo =
    theme === "dark"
      ? config.branding.darkLogo || config.branding.lightLogo
      : config.branding.lightLogo || config.branding.darkLogo;

  const iconSize =
    size === "sm" ? "h-7 w-7" : size === "lg" ? "h-10 w-10" : "h-8 w-8";
  const textSize =
    size === "sm" ? "text-sm" : size === "lg" ? "text-lg" : "text-base";

  if (customLogo && !iconOnly) {
    return (
      <div className={cn("inline-flex items-center gap-2.5", className)}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={customLogo}
          alt={config.branding.storeName}
          className={cn(
            "object-contain",
            size === "sm" ? "h-7" : size === "lg" ? "h-10" : "h-8"
          )}
        />
      </div>
    );
  }

  const storeName = config.branding.storeName || "VoltGear";
  const isDefaultVoltGear = storeName.toLowerCase() === "voltgear";

  return (
    <div className={cn("inline-flex items-center gap-2.5", className)}>
      <BrandIcon className={iconSize} />
      {!iconOnly && (
        <div className="leading-none">
          <span className={cn("block font-bold tracking-tight text-primary", textSize)}>
            {isDefaultVoltGear ? (
              <>
                Volt<span style={{ color: "var(--accent-secondary)" }}>Gear</span>
              </>
            ) : (
              storeName
            )}
          </span>
          {(subtitle || config.branding.tagline) && (
            <span className="mt-0.5 hidden font-mono text-[10px] uppercase tracking-widest text-muted sm:block">
              {subtitle || config.branding.tagline}
            </span>
          )}
        </div>
      )}
    </div>
  );
}
