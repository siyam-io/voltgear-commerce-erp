"use client";

import React, { useCallback, useEffect, useState } from "react";
import { Eye } from "lucide-react";
import { CrudPageShell } from "@/components/shared/CrudPageShell";
import { AuditDiffViewer, AuditLogRecord } from "@/components/shared/AuditDiffViewer";
import { DataTable, ColumnDef, Badge, Button, Select } from "@/components/ui";
import { formatDateTime } from "@/lib/utils";

export default function AdminAuditLogsPage() {
  const [logs, setLogs] = useState<AuditLogRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [actionFilter, setActionFilter] = useState("ALL");
  const [selected, setSelected] = useState<AuditLogRecord | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const qs = new URLSearchParams();
      if (actionFilter !== "ALL") qs.set("action", actionFilter);
      const res = await fetch(`/api/admin/audit-logs?${qs.toString()}`, { cache: "no-store" });
      if (res.ok) {
        const d = await res.json();
        setLogs(d.logs || []);
      }
    } finally {
      setLoading(false);
    }
  }, [actionFilter]);

  useEffect(() => {
    void load();
  }, [load]);

  const columns: ColumnDef<AuditLogRecord>[] = [
    {
      key: "createdAt",
      header: "Timestamp",
      sortable: true,
      cell: (row) => <span className="font-mono text-[11px] text-muted">{formatDateTime(row.createdAt)}</span>,
    },
    {
      key: "actorName",
      header: "Actor",
      cell: (row) => (
        <div>
          <div className="text-xs font-medium text-primary">{row.actorName}</div>
          <div className="text-[11px] text-muted">{row.actorEmail || "—"}</div>
        </div>
      ),
    },
    {
      key: "action",
      header: "Action",
      cell: (row) => (
        <Badge
          variant={
            row.action === "DELETE"
              ? "danger"
              : row.action === "CREATE"
                ? "success"
                : row.action === "STOCK_ADJUST" || row.action === "STATUS_CHANGE"
                  ? "warning"
                  : "info"
          }
        >
          {row.action}
        </Badge>
      ),
    },
    {
      key: "module",
      header: "Module",
      cell: (row) => <span className="font-mono text-xs uppercase text-secondary">{row.module}</span>,
    },
    {
      key: "summary",
      header: "Summary",
      cell: (row) => <span className="text-xs text-primary">{row.summary}</span>,
    },
    {
      key: "inspect",
      header: "Diff",
      className: "text-right",
      cell: (row) => (
        <Button variant="ghost" size="sm" onClick={() => setSelected(row)}>
          <Eye className="h-3.5 w-3.5" />
          Inspect
        </Button>
      ),
    },
  ];

  return (
    <CrudPageShell
      title="Audit Logs"
      description="Immutable chronological record of all administrative mutations, stock movements, and logins."
      breadcrumbs={[{ label: "Admin", href: "/admin" }, { label: "Audit Logs" }]}
    >
      <DataTable
        data={logs}
        columns={columns}
        loading={loading}
        searchPlaceholder="Search by actor, module, entity ID, summary..."
        toolbarExtra={
          <Select
            value={actionFilter}
            onChange={(e) => setActionFilter(e.target.value)}
            className="h-8 w-40 text-xs"
            options={[
              { value: "ALL", label: "All Actions" },
              { value: "CREATE", label: "CREATE" },
              { value: "UPDATE", label: "UPDATE" },
              { value: "DELETE", label: "DELETE" },
              { value: "STATUS_CHANGE", label: "STATUS_CHANGE" },
              { value: "STOCK_ADJUST", label: "STOCK_ADJUST" },
              { value: "LOGIN", label: "LOGIN" },
            ]}
          />
        }
      />
      <AuditDiffViewer log={selected} onClose={() => setSelected(null)} />
    </CrudPageShell>
  );
}
