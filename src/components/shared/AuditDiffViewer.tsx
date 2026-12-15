"use client";

import React from "react";
import { Modal } from "@/components/ui/Modal";
import { Badge } from "@/components/ui/Badge";
import { formatDateTime } from "@/lib/utils";

export interface AuditLogRecord {
  id: string;
  actorName: string;
  actorEmail?: string | null;
  action: string;
  module: string;
  entityId?: string | null;
  summary: string;
  beforeJson?: unknown;
  afterJson?: unknown;
  ipAddress?: string | null;
  userAgent?: string | null;
  createdAt: string;
}

export function AuditDiffViewer({
  log,
  onClose,
}: {
  log: AuditLogRecord | null;
  onClose: () => void;
}) {
  return (
    <Modal
      open={Boolean(log)}
      onClose={onClose}
      title="Audit Log Inspection"
      description={log ? `${log.module.toUpperCase()} • ${formatDateTime(log.createdAt)}` : undefined}
      size="xl"
    >
      {log && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 gap-3 rounded-md border border-border bg-subtle/50 p-3 text-xs sm:grid-cols-3">
            <div>
              <span className="block text-muted">Actor</span>
              <span className="font-medium text-primary">{log.actorName}</span>
              {log.actorEmail && <span className="block text-[11px] text-muted">{log.actorEmail}</span>}
            </div>
            <div>
              <span className="block text-muted">Action & Entity</span>
              <div className="mt-0.5 flex items-center gap-1.5">
                <Badge variant="info">{log.action}</Badge>
                <span className="font-mono text-[11px] text-secondary">{log.entityId || "—"}</span>
              </div>
            </div>
            <div>
              <span className="block text-muted">Client Metadata</span>
              <span className="font-mono text-[11px] text-secondary">{log.ipAddress || "127.0.0.1"}</span>
            </div>
          </div>

          <p className="text-sm text-primary">{log.summary}</p>

          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            <div className="rounded-md border border-border bg-canvas">
              <div className="border-b border-border px-3 py-1.5 text-[11px] font-semibold uppercase tracking-wider text-muted">
                Before State
              </div>
              <pre className="max-h-72 overflow-auto p-3 font-mono text-[11px] text-secondary">
                {log.beforeJson ? JSON.stringify(log.beforeJson, null, 2) : "No previous state"}
              </pre>
            </div>
            <div className="rounded-md border border-border bg-canvas">
              <div className="border-b border-border px-3 py-1.5 text-[11px] font-semibold uppercase tracking-wider text-muted">
                After State
              </div>
              <pre className="max-h-72 overflow-auto p-3 font-mono text-[11px] text-primary">
                {log.afterJson ? JSON.stringify(log.afterJson, null, 2) : "No subsequent state"}
              </pre>
            </div>
          </div>
        </div>
      )}
    </Modal>
  );
}
