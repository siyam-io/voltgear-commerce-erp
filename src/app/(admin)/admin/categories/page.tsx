"use client";

import React, { useCallback, useEffect, useState } from "react";
import { Plus, Pencil, Trash2 } from "lucide-react";
import { CrudPageShell } from "@/components/shared/CrudPageShell";
import {
  DataTable,
  ColumnDef,
  Button,
  Badge,
  Modal,
  Input,
  Select,
  Textarea,
  Switch,
  FileUpload,
  ConfirmDialog,
  useToast,
} from "@/components/ui";

interface CategoryRecord {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  image: string | null;
  parentId: string | null;
  parent: { id: string; name: string } | null;
  sortOrder: number;
  isActive: boolean;
  seoTitle: string | null;
  seoDescription: string | null;
  metaTitle?: string | null;
  metaDescription?: string | null;
  ogImage?: string | null;
  _count: { products: number; children: number };
}

export default function AdminCategoriesPage() {
  const { toast } = useToast();
  const [categories, setCategories] = useState<CategoryRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<CategoryRecord | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<CategoryRecord | null>(null);
  const [saving, setSaving] = useState(false);

  const [name, setName] = useState("");
  const [slug, setSlug] = useState("");
  const [parentId, setParentId] = useState("");
  const [description, setDescription] = useState("");
  const [image, setImage] = useState("");
  const [sortOrder, setSortOrder] = useState(0);
  const [isActive, setIsActive] = useState(true);
  const [seoTitle, setSeoTitle] = useState("");
  const [seoDescription, setSeoDescription] = useState("");
  const [ogImage, setOgImage] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/categories", { cache: "no-store" });
      if (res.ok) {
        const d = await res.json();
        setCategories(d.categories || []);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const openCreate = () => {
    setEditing(null);
    setName("");
    setSlug("");
    setParentId("");
    setDescription("");
    setImage("");
    setSortOrder(categories.length + 1);
    setIsActive(true);
    setSeoTitle("");
    setSeoDescription("");
    setOgImage("");
    setModalOpen(true);
  };

  const openEdit = (cat: CategoryRecord) => {
    setEditing(cat);
    setName(cat.name);
    setSlug(cat.slug);
    setParentId(cat.parentId || "");
    setDescription(cat.description || "");
    setImage(cat.image || "");
    setSortOrder(cat.sortOrder);
    setIsActive(cat.isActive);
    setSeoTitle(cat.metaTitle || cat.seoTitle || "");
    setSeoDescription(cat.metaDescription || cat.seoDescription || "");
    setOgImage(cat.ogImage || "");
    setModalOpen(true);
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      const url = editing ? `/api/admin/categories/${editing.id}` : "/api/admin/categories";
      const res = await fetch(url, {
        method: editing ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          slug: slug || undefined,
          parentId: parentId || null,
          description: description || null,
          image: image || null,
          sortOrder: Number(sortOrder),
          isActive,
          seoTitle: seoTitle || null,
          seoDescription: seoDescription || null,
          metaTitle: seoTitle || null,
          metaDescription: seoDescription || null,
          ogImage: ogImage || null,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Save failed");
      toast({ type: "success", title: editing ? "Category updated" : "Category created" });
      setModalOpen(false);
      await load();
    } catch (err) {
      toast({
        type: "error",
        title: "Save failed",
        description: err instanceof Error ? err.message : "Error",
      });
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    const res = await fetch(`/api/admin/categories/${deleteTarget.id}`, { method: "DELETE" });
    const data = await res.json();
    if (!res.ok) {
      toast({ type: "error", title: "Delete blocked", description: data.error });
    } else {
      toast({ type: "success", title: "Category deleted" });
      await load();
    }
    setDeleteTarget(null);
  };

  const columns: ColumnDef<CategoryRecord>[] = [
    {
      key: "name",
      header: "Category",
      sortable: true,
      cell: (row) => (
        <div>
          <div className="font-medium text-primary">{row.name}</div>
          <div className="font-mono text-[11px] text-muted">/{row.slug}</div>
        </div>
      ),
    },
    {
      key: "parent",
      header: "Parent",
      cell: (row) => (
        <span className="text-xs text-secondary">{row.parent?.name || "Top-Level"}</span>
      ),
    },
    {
      key: "products",
      header: "Products",
      cell: (row) => <span className="font-mono text-xs tabular-nums">{row._count.products}</span>,
    },
    {
      key: "sortOrder",
      header: "Sort",
      sortable: true,
      sortValue: (row) => row.sortOrder,
      cell: (row) => <span className="font-mono text-xs tabular-nums">{row.sortOrder}</span>,
    },
    {
      key: "isActive",
      header: "Status",
      cell: (row) => (
        <Badge variant={row.isActive ? "success" : "neutral"}>
          {row.isActive ? "Active" : "Hidden"}
        </Badge>
      ),
    },
    {
      key: "actions",
      header: "Actions",
      className: "text-right",
      cell: (row) => (
        <div className="inline-flex items-center gap-1">
          <Button variant="ghost" size="icon" onClick={() => openEdit(row)}>
            <Pencil className="h-4 w-4" />
          </Button>
          <Button variant="ghost" size="icon" onClick={() => setDeleteTarget(row)}>
            <Trash2 className="h-4 w-4 text-status-danger" />
          </Button>
        </div>
      ),
    },
  ];

  return (
    <CrudPageShell
      title="Categories"
      description="Organize hardware taxonomy with parent-child hierarchy and SEO metadata."
      breadcrumbs={[{ label: "Admin", href: "/admin" }, { label: "Categories" }]}
      actions={
        <Button size="sm" onClick={openCreate}>
          <Plus className="h-4 w-4" />
          Add Category
        </Button>
      }
    >
      <DataTable data={categories} columns={columns} loading={loading} />

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? "Edit Category" : "New Category"}
        size="lg"
        footer={
          <>
            <Button variant="outline" size="sm" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button size="sm" loading={saving} onClick={handleSave}>
              Save Category
            </Button>
          </>
        }
      >
        <div className="space-y-3.5">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <Input label="Category Name" value={name} onChange={(e) => setName(e.target.value)} required />
            <Input label="Slug (Auto if blank)" value={slug} onChange={(e) => setSlug(e.target.value)} />
            <Select
              label="Parent Category"
              value={parentId}
              onChange={(e) => setParentId(e.target.value)}
              options={[
                { value: "", label: "None (Top-Level)" },
                ...categories
                  .filter((c) => c.id !== editing?.id)
                  .map((c) => ({ value: c.id, label: c.name })),
              ]}
            />
            <Input label="Sort Order" type="number" value={sortOrder} onChange={(e) => setSortOrder(Number(e.target.value))} />
          </div>
          <Textarea label="Description" value={description} onChange={(e) => setDescription(e.target.value)} rows={2} />
          <FileUpload
            label="Category Image"
            value={image}
            onChange={setImage}
            preset="category"
            folder="voltgear/categories"
          />
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <Input
              label="Meta Title"
              value={seoTitle}
              onChange={(e) => setSeoTitle(e.target.value)}
              placeholder="Defaults to Category Name"
            />
            <Input
              label="Open Graph Image URL"
              value={ogImage}
              onChange={(e) => setOgImage(e.target.value)}
              placeholder="Defaults to Category Image"
            />
          </div>
          <Textarea
            label="Meta Description"
            rows={2}
            value={seoDescription}
            onChange={(e) => setSeoDescription(e.target.value)}
            placeholder="Defaults to Category Description"
          />
          <Switch checked={isActive} onChange={setIsActive} label="Active on Storefront" />
        </div>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        title="Delete Category"
        description={`Delete category "${deleteTarget?.name}"?`}
        confirmLabel="Delete"
        destructive
      />
    </CrudPageShell>
  );
}
