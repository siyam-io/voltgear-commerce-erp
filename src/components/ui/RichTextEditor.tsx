"use client";

import React, { useState } from "react";
import { Bold, Italic, Heading2, List, Link2, Eye, Edit3 } from "lucide-react";

export interface RichTextEditorProps {
  label?: string;
  value: string;
  onChange: (value: string) => void;
  rows?: number;
  placeholder?: string;
}

export function RichTextEditor({
  label,
  value,
  onChange,
  rows = 8,
  placeholder = "Write detailed technical documentation or article content...",
}: RichTextEditorProps) {
  const [preview, setPreview] = useState(false);

  const insertToken = (prefix: string, suffix = "") => {
    onChange(`${value}${value && !value.endsWith("\n") ? "\n" : ""}${prefix}${suffix}`);
  };

  return (
    <div className="space-y-1.5">
      {label && <label className="block text-xs font-medium text-secondary">{label}</label>}
      <div className="overflow-hidden rounded-md border border-border-strong bg-surface">
        <div className="flex items-center justify-between border-b border-border bg-subtle/60 px-2 py-1.5">
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => insertToken("**", "**")}
              className="rounded-sm p-1.5 text-secondary hover:bg-surface hover:text-primary"
              title="Bold"
            >
              <Bold className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={() => insertToken("*", "*")}
              className="rounded-sm p-1.5 text-secondary hover:bg-surface hover:text-primary"
              title="Italic"
            >
              <Italic className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={() => insertToken("## Heading\n")}
              className="rounded-sm p-1.5 text-secondary hover:bg-surface hover:text-primary"
              title="Heading"
            >
              <Heading2 className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={() => insertToken("- List item")}
              className="rounded-sm p-1.5 text-secondary hover:bg-surface hover:text-primary"
              title="Bullet List"
            >
              <List className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={() => insertToken("[Link label](https://example.com)")}
              className="rounded-sm p-1.5 text-secondary hover:bg-surface hover:text-primary"
              title="Insert Link"
            >
              <Link2 className="h-3.5 w-3.5" />
            </button>
          </div>
          <button
            type="button"
            onClick={() => setPreview((p) => !p)}
            className="inline-flex items-center gap-1 rounded-sm px-2 py-1 text-xs font-medium text-secondary hover:bg-surface hover:text-primary"
          >
            {preview ? <Edit3 className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
            {preview ? "Edit" : "Preview"}
          </button>
        </div>

        {preview ? (
          <div className="min-h-[180px] whitespace-pre-wrap p-3.5 text-sm leading-relaxed text-primary">
            {value || <span className="text-muted">Nothing to preview.</span>}
          </div>
        ) : (
          <textarea
            value={value}
            onChange={(e) => onChange(e.target.value)}
            rows={rows}
            placeholder={placeholder}
            className="w-full resize-y bg-surface p-3 text-sm text-primary placeholder:text-muted focus:outline-none"
          />
        )}
      </div>
    </div>
  );
}
