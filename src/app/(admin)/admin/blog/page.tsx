"use client";

import React, { useCallback, useEffect, useState } from "react";
import dynamic from "next/dynamic";
import { Plus, Pencil, Trash2 } from "lucide-react";
import { CrudPageShell } from "@/components/shared/CrudPageShell";
import {
  DataTable,
  ColumnDef,
  Button,
  Badge,
  Modal,
  Input,
  Textarea,
  Switch,
  FileUpload,
  ConfirmDialog,
  Skeleton,
  useToast,
} from "@/components/ui";
import { formatDate } from "@/lib/utils";

const RichTextEditor = dynamic(
  () => import("@/components/ui/RichTextEditor").then((m) => m.RichTextEditor),
  {
    ssr: false,
    loading: () => <Skeleton className="h-44 w-full" />,
  }
);

interface BlogPostRecord {
  id: string;
  title: string;
  slug: string;
  coverImage: string | null;
  category: string;
  excerpt: string;
  content: string;
  tags: string[];
  authorName: string;
  isPublished: boolean;
  publishedAt: string | null;
  metaTitle?: string | null;
  metaDescription?: string | null;
  ogImage?: string | null;
  createdAt: string;
}

export default function AdminBlogPage() {
  const { toast } = useToast();
  const [posts, setPosts] = useState<BlogPostRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<BlogPostRecord | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<BlogPostRecord | null>(null);
  const [saving, setSaving] = useState(false);

  const [title, setTitle] = useState("");
  const [slug, setSlug] = useState("");
  const [category, setCategory] = useState("Charging Tech");
  const [coverImage, setCoverImage] = useState("");
  const [excerpt, setExcerpt] = useState("");
  const [content, setContent] = useState("");
  const [tagsText, setTagsText] = useState("");
  const [metaTitle, setMetaTitle] = useState("");
  const [metaDescription, setMetaDescription] = useState("");
  const [ogImage, setOgImage] = useState("");
  const [isPublished, setIsPublished] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/blog", { cache: "no-store" });
      if (res.ok) {
        const d = await res.json();
        setPosts(d.posts || []);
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
    setTitle("");
    setSlug("");
    setCategory("Charging Tech");
    setCoverImage("");
    setExcerpt("");
    setContent("");
    setTagsText("GaN, USB-C");
    setMetaTitle("");
    setMetaDescription("");
    setOgImage("");
    setIsPublished(true);
    setModalOpen(true);
  };

  const openEdit = (p: BlogPostRecord) => {
    setEditing(p);
    setTitle(p.title);
    setSlug(p.slug);
    setCategory(p.category);
    setCoverImage(p.coverImage || "");
    setExcerpt(p.excerpt);
    setContent(p.content);
    setTagsText(p.tags.join(", "));
    setMetaTitle(p.metaTitle || "");
    setMetaDescription(p.metaDescription || "");
    setOgImage(p.ogImage || "");
    setIsPublished(p.isPublished);
    setModalOpen(true);
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      const tags = tagsText
        .split(",")
        .map((t) => t.trim())
        .filter(Boolean);
      const url = editing ? `/api/admin/blog/${editing.id}` : "/api/admin/blog";
      const res = await fetch(url, {
        method: editing ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title,
          slug: slug || undefined,
          category,
          coverImage: coverImage || null,
          excerpt,
          content,
          tags,
          metaTitle: metaTitle.trim() || null,
          metaDescription: metaDescription.trim() || null,
          ogImage: ogImage.trim() || null,
          isPublished,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Save failed");
      toast({ type: "success", title: editing ? "Post updated" : "Post created" });
      setModalOpen(false);
      await load();
    } catch (err) {
      toast({ type: "error", title: "Save failed", description: err instanceof Error ? err.message : "Error" });
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    await fetch(`/api/admin/blog/${deleteTarget.id}`, { method: "DELETE" });
    toast({ type: "success", title: "Post deleted" });
    setDeleteTarget(null);
    await load();
  };

  const columns: ColumnDef<BlogPostRecord>[] = [
    {
      key: "title",
      header: "Article",
      sortable: true,
      cell: (row) => (
        <div>
          <div className="font-medium text-primary">{row.title}</div>
          <div className="font-mono text-[11px] text-muted">/blog/{row.slug}</div>
        </div>
      ),
    },
    {
      key: "category",
      header: "Category",
      cell: (row) => <Badge variant="neutral">{row.category}</Badge>,
    },
    {
      key: "authorName",
      header: "Author",
      cell: (row) => <span className="text-xs text-secondary">{row.authorName}</span>,
    },
    {
      key: "isPublished",
      header: "Status",
      cell: (row) => (
        <Badge variant={row.isPublished ? "success" : "warning"}>
          {row.isPublished ? "Published" : "Draft"}
        </Badge>
      ),
    },
    {
      key: "publishedAt",
      header: "Date",
      cell: (row) => <span className="text-xs text-muted">{formatDate(row.publishedAt || row.createdAt)}</span>,
    },
    {
      key: "actions",
      header: "Actions",
      className: "text-right",
      cell: (row) => (
        <div className="inline-flex gap-1">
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
      title="Editorial Blog"
      description="Publish charging guides, hardware teardowns, and buying tutorials."
      breadcrumbs={[{ label: "Admin", href: "/admin" }, { label: "Blog" }]}
      actions={
        <Button size="sm" onClick={openCreate}>
          <Plus className="h-4 w-4" />
          New Article
        </Button>
      }
    >
      <DataTable data={posts} columns={columns} loading={loading} />

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? "Edit Article" : "New Blog Article"}
        size="xl"
        footer={
          <>
            <Button variant="outline" size="sm" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button size="sm" loading={saving} onClick={handleSave}>
              Save Article
            </Button>
          </>
        }
      >
        <div className="space-y-3.5">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <Input label="Title" value={title} onChange={(e) => setTitle(e.target.value)} required />
            <Input label="Slug (Auto if blank)" value={slug} onChange={(e) => setSlug(e.target.value)} />
            <Input label="Category" value={category} onChange={(e) => setCategory(e.target.value)} />
            <Input label="Tags (Comma separated)" value={tagsText} onChange={(e) => setTagsText(e.target.value)} />
          </div>
          <FileUpload
            label="Cover Image"
            value={coverImage}
            onChange={setCoverImage}
            preset="banner"
            folder="voltgear/blog"
          />
          <Textarea label="Excerpt" value={excerpt} onChange={(e) => setExcerpt(e.target.value)} rows={2} />
          <RichTextEditor label="Content" value={content} onChange={setContent} rows={8} />
          <div className="rounded-md border border-border bg-subtle/30 p-3.5 space-y-3">
            <div className="text-xs font-semibold uppercase tracking-wider text-secondary">
              Search Engine &amp; Social Metadata (Optional)
            </div>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <Input
                label="Meta Title"
                value={metaTitle}
                onChange={(e) => setMetaTitle(e.target.value)}
                placeholder="Defaults to Article Title"
              />
              <Input
                label="Open Graph Image URL"
                value={ogImage}
                onChange={(e) => setOgImage(e.target.value)}
                placeholder="Defaults to Cover Image"
              />
            </div>
            <Textarea
              label="Meta Description"
              rows={2}
              value={metaDescription}
              onChange={(e) => setMetaDescription(e.target.value)}
              placeholder="Defaults to Article Excerpt"
            />
          </div>
          <Switch checked={isPublished} onChange={setIsPublished} label="Publish immediately" />
        </div>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        title="Delete Article"
        description={`Delete "${deleteTarget?.title}"?`}
        confirmLabel="Delete"
        destructive
      />
    </CrudPageShell>
  );
}
