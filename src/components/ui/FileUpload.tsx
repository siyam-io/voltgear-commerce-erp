"use client";

import React, { useRef, useState } from "react";
import { UploadCloud, X, AlertCircle, CheckCircle2, Loader2, RefreshCw } from "lucide-react";
import { cn } from "@/lib/utils";

export type UploadImagePreset = "product" | "category" | "banner" | "avatar" | "logo" | "default";

const PRESET_HINTS: Record<UploadImagePreset, string> = {
  product: "1000×750 WebP",
  category: "800×600 WebP",
  banner: "1280×720 WebP",
  avatar: "400×400 WebP",
  logo: "Max 512×200 WebP",
  default: "Max 1200×1200 WebP",
};

export interface FileUploadProps {
  label?: string;
  value: string;
  onChange: (url: string) => void;
  preset?: UploadImagePreset;
  folder?: string;
  compact?: boolean;
  placeholder?: string;
}

interface UploadStats {
  width: number;
  height: number;
  format: string;
  processedBytes: number;
  savedPercent: number;
}

function formatKb(bytes: number): string {
  return `${Math.max(1, Math.round(bytes / 1024))} KB`;
}

export function FileUpload({
  label,
  value,
  onChange,
  preset = "default",
  folder,
  compact = false,
}: FileUploadProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [stats, setStats] = useState<UploadStats | null>(null);

  const uploadFile = async (file: File) => {
    if (!file.type.startsWith("image/")) {
      setError("Only image files (PNG, JPG, WebP, SVG) are supported.");
      return;
    }

    setUploading(true);
    setError(null);
    setStats(null);
    try {
      const formData = new FormData();
      formData.append("file", file);
      formData.append("preset", preset);
      if (folder) formData.append("folder", folder);

      const res = await fetch("/api/upload/cloudinary", {
        method: "POST",
        body: formData,
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Cloudinary upload failed");
      }
      onChange(data.url);
      setStats({
        width: data.width,
        height: data.height,
        format: data.format,
        processedBytes: data.processedBytes,
        savedPercent: data.savedPercent,
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Upload failed");
    } finally {
      setUploading(false);
      if (inputRef.current) inputRef.current.value = "";
    }
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) void uploadFile(file);
  };

  const handleDragOver = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    if (!dragging) setDragging(true);
  };

  const handleDragLeave = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setDragging(false);
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) void uploadFile(file);
  };

  return (
    <div className="space-y-1.5">
      {label && <label className="block text-xs font-medium text-secondary">{label}</label>}

      <input
        ref={inputRef}
        type="file"
        accept="image/*"
        onChange={handleInputChange}
        className="hidden"
      />

      <div
        onDragOver={handleDragOver}
        onDragEnter={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        onClick={() => !uploading && inputRef.current?.click()}
        role="button"
        tabIndex={0}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            if (!uploading) inputRef.current?.click();
          }
        }}
        className={cn(
          "relative flex cursor-pointer items-center justify-center rounded-md border border-dashed transition-colors select-none",
          dragging
            ? "border-accent bg-accent-soft"
            : "border-border-strong bg-canvas hover:border-accent hover:bg-subtle/50",
          uploading && "pointer-events-none opacity-75",
          compact ? "p-2.5" : "p-4"
        )}
      >
        {uploading ? (
          <div className="flex items-center gap-2.5 py-2 text-xs font-medium text-primary">
            <Loader2 className="h-4 w-4 animate-spin text-accent-secondary" />
            <span>Optimizing ({PRESET_HINTS[preset]}) & uploading to Cloudinary...</span>
          </div>
        ) : value ? (
          <div className="flex w-full items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={value}
                alt="Uploaded image preview"
                className={cn(
                  "rounded-sm border border-border object-cover bg-surface shrink-0",
                  compact ? "h-10 w-14" : "h-16 w-24"
                )}
              />
              <div className="min-w-0">
                <div className="text-xs font-medium text-primary">
                  Image ready — drop a new file or click to replace
                </div>
                <div className="mt-0.5 text-[11px] text-muted">
                  Auto-optimized to {PRESET_HINTS[preset]}
                </div>
              </div>
            </div>

            <div className="flex items-center gap-1 shrink-0">
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  inputRef.current?.click();
                }}
                className="inline-flex h-8 items-center gap-1 rounded-md border border-border bg-surface px-2.5 text-xs font-medium text-secondary hover:bg-subtle hover:text-primary"
                title="Replace image"
              >
                <RefreshCw className="h-3.5 w-3.5" />
                {!compact && <span>Replace</span>}
              </button>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onChange("");
                  setStats(null);
                  setError(null);
                }}
                className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-border bg-surface text-status-danger hover:bg-status-danger-bg"
                aria-label="Remove image"
                title="Remove image"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        ) : (
          <div
            className={cn(
              "flex items-center gap-3 text-center",
              compact ? "flex-row py-0.5" : "flex-col py-2"
            )}
          >
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md border border-border bg-surface text-muted">
              <UploadCloud className="h-4 w-4" />
            </div>
            <div className={compact ? "text-left" : "text-center"}>
              <p className="text-xs font-medium text-primary">
                {dragging ? "Drop image here" : "Drag & drop an image here, or click to browse"}
              </p>
              <p className="mt-0.5 text-[11px] text-muted">
                Auto-compressed to {PRESET_HINTS[preset]} • Stored on Cloudinary
              </p>
            </div>
          </div>
        )}
      </div>

      {error && (
        <div className="flex items-start gap-1.5 rounded-md border border-status-danger/30 bg-status-danger-bg px-2.5 py-1.5 text-xs text-status-danger">
          <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {stats && (
        <div className="flex items-center gap-1.5 font-mono text-[11px] text-status-success">
          <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
          <span>
            Optimized: {stats.width}×{stats.height} {stats.format} • {formatKb(stats.processedBytes)}
            {stats.savedPercent > 0 ? ` (-${stats.savedPercent}% saved)` : ""}
          </span>
        </div>
      )}
    </div>
  );
}
