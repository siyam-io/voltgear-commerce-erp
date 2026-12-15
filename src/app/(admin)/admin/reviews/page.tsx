"use client";

import React, { useCallback, useEffect, useState } from "react";
import { Star, MessageSquareReply, Trash2 } from "lucide-react";
import { CrudPageShell } from "@/components/shared/CrudPageShell";
import {
  DataTable,
  ColumnDef,
  Button,
  Badge,
  Modal,
  Select,
  Textarea,
  ConfirmDialog,
  useToast,
} from "@/components/ui";
import { formatDate } from "@/lib/utils";

interface ReviewRecord {
  id: string;
  reviewerName: string;
  reviewerEmail: string | null;
  rating: number;
  title: string;
  comment: string;
  status: "PENDING" | "APPROVED" | "HIDDEN";
  adminReply: string | null;
  createdAt: string;
  product: { id: string; title: string; slug: string };
}

export default function AdminReviewsPage() {
  const { toast } = useToast();
  const [reviews, setReviews] = useState<ReviewRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState("ALL");

  const [moderating, setModerating] = useState<ReviewRecord | null>(null);
  const [editStatus, setEditStatus] = useState<"PENDING" | "APPROVED" | "HIDDEN">("APPROVED");
  const [adminReply, setAdminReply] = useState("");
  const [saving, setSaving] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<ReviewRecord | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/reviews", { cache: "no-store" });
      if (res.ok) {
        const d = await res.json();
        setReviews(d.reviews || []);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const filtered = reviews.filter((r) => (statusFilter === "ALL" ? true : r.status === statusFilter));

  const openModerate = (r: ReviewRecord) => {
    setModerating(r);
    setEditStatus(r.status);
    setAdminReply(r.adminReply || "");
  };

  const handleSave = async () => {
    if (!moderating) return;
    setSaving(true);
    try {
      const res = await fetch("/api/admin/reviews", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: moderating.id,
          status: editStatus,
          adminReply: adminReply.trim() || null,
        }),
      });
      if (!res.ok) throw new Error("Update failed");
      toast({ type: "success", title: "Review updated" });
      setModerating(null);
      await load();
    } catch {
      toast({ type: "error", title: "Failed to update review" });
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    await fetch(`/api/admin/reviews?id=${deleteTarget.id}`, { method: "DELETE" });
    toast({ type: "success", title: "Review deleted" });
    setDeleteTarget(null);
    await load();
  };

  const columns: ColumnDef<ReviewRecord>[] = [
    {
      key: "product",
      header: "Product & Reviewer",
      cell: (row) => (
        <div>
          <div className="font-medium text-primary text-xs">{row.product.title}</div>
          <div className="text-[11px] text-muted">
            By {row.reviewerName} • {formatDate(row.createdAt)}
          </div>
        </div>
      ),
    },
    {
      key: "rating",
      header: "Rating",
      sortable: true,
      sortValue: (row) => row.rating,
      cell: (row) => (
        <div className="flex items-center gap-0.5 text-status-warning">
          {Array.from({ length: 5 }).map((_, i) => (
            <Star
              key={i}
              className={`h-3.5 w-3.5 ${i < row.rating ? "fill-current" : "opacity-25"}`}
            />
          ))}
        </div>
      ),
    },
    {
      key: "comment",
      header: "Review",
      cell: (row) => (
        <div className="max-w-md">
          <div className="text-xs font-semibold text-primary">{row.title}</div>
          <p className="line-clamp-2 text-xs text-secondary">{row.comment}</p>
          {row.adminReply && (
            <p className="mt-1 text-[11px] text-status-info">Reply: {row.adminReply}</p>
          )}
        </div>
      ),
    },
    {
      key: "status",
      header: "Status",
      cell: (row) => (
        <Badge
          variant={
            row.status === "APPROVED" ? "success" : row.status === "PENDING" ? "warning" : "neutral"
          }
        >
          {row.status}
        </Badge>
      ),
    },
    {
      key: "actions",
      header: "Actions",
      className: "text-right",
      cell: (row) => (
        <div className="inline-flex gap-1">
          <Button variant="ghost" size="icon" onClick={() => openModerate(row)} title="Moderate / Reply">
            <MessageSquareReply className="h-4 w-4" />
          </Button>
          <Button variant="ghost" size="icon" onClick={() => setDeleteTarget(row)} title="Delete">
            <Trash2 className="h-4 w-4 text-status-danger" />
          </Button>
        </div>
      ),
    },
  ];

  return (
    <CrudPageShell
      title="Reviews Moderation"
      description="Approve, hide, reply to, or remove customer product reviews."
      breadcrumbs={[{ label: "Admin", href: "/admin" }, { label: "Reviews" }]}
    >
      <DataTable
        data={filtered}
        columns={columns}
        loading={loading}
        toolbarExtra={
          <Select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="h-8 w-36 text-xs"
            options={[
              { value: "ALL", label: "All Statuses" },
              { value: "APPROVED", label: "Approved" },
              { value: "PENDING", label: "Pending" },
              { value: "HIDDEN", label: "Hidden" },
            ]}
          />
        }
      />

      <Modal
        open={Boolean(moderating)}
        onClose={() => setModerating(null)}
        title="Moderate Review"
        description={moderating?.product.title}
        size="md"
        footer={
          <>
            <Button variant="outline" size="sm" onClick={() => setModerating(null)}>
              Cancel
            </Button>
            <Button size="sm" loading={saving} onClick={handleSave}>
              Save Moderation
            </Button>
          </>
        }
      >
        {moderating && (
          <div className="space-y-4">
            <div className="rounded-md border border-border bg-subtle/40 p-3 text-xs space-y-1">
              <div className="font-semibold text-primary">{moderating.title}</div>
              <p className="text-secondary">{moderating.comment}</p>
            </div>
            <Select
              label="Visibility Status"
              value={editStatus}
              onChange={(e) => setEditStatus(e.target.value as typeof editStatus)}
              options={[
                { value: "APPROVED", label: "Approved (Visible on Storefront)" },
                { value: "PENDING", label: "Pending Review" },
                { value: "HIDDEN", label: "Hidden" },
              ]}
            />
            <Textarea
              label="Official Admin Reply"
              value={adminReply}
              onChange={(e) => setAdminReply(e.target.value)}
              placeholder="Write a public response from the VoltGear team..."
              rows={3}
            />
          </div>
        )}
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        title="Delete Review"
        description={`Permanently delete review by ${deleteTarget?.reviewerName}?`}
        confirmLabel="Delete"
        destructive
      />
    </CrudPageShell>
  );
}
