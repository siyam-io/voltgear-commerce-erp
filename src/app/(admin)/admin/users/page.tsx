"use client";

import React, { useCallback, useEffect, useState } from "react";
import { Plus, Pencil, Trash2, History } from "lucide-react";
import { CrudPageShell } from "@/components/shared/CrudPageShell";
import { CurrencyDisplay } from "@/components/shared/CurrencyDisplay";
import {
  DataTable,
  ColumnDef,
  Button,
  Badge,
  Modal,
  Drawer,
  Input,
  Select,
  Switch,
  ConfirmDialog,
  useToast,
} from "@/components/ui";
import { formatDateTime } from "@/lib/utils";

interface UserRecord {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  isAdmin: boolean;
  status: "ACTIVE" | "SUSPENDED";
  roleId: string | null;
  role: { id: string; name: string; slug: string } | null;
  lastLoginAt: string | null;
  createdAt: string;
  _count: { orders: number };
}

export default function AdminUsersPage() {
  const { toast } = useToast();
  const [users, setUsers] = useState<UserRecord[]>([]);
  const [roles, setRoles] = useState<Array<{ id: string; name: string; slug: string }>>([]);
  const [loading, setLoading] = useState(true);

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<UserRecord | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<UserRecord | null>(null);
  const [saving, setSaving] = useState(false);

  const [historyUser, setHistoryUser] = useState<UserRecord | null>(null);
  const [historyOrders, setHistoryOrders] = useState<
    Array<{ id: string; orderNumber: string; grandTotal: number; status: string; createdAt: string }>
  >([]);

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [isAdmin, setIsAdmin] = useState(false);
  const [roleId, setRoleId] = useState("");
  const [status, setStatus] = useState<"ACTIVE" | "SUSPENDED">("ACTIVE");

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/users", { cache: "no-store" });
      if (res.ok) {
        const d = await res.json();
        setUsers(d.users || []);
        setRoles(d.roles || []);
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
    setEmail("");
    setPhone("");
    setPassword("");
    setIsAdmin(true);
    setRoleId(roles[0]?.id || "");
    setStatus("ACTIVE");
    setModalOpen(true);
  };

  const openEdit = (u: UserRecord) => {
    setEditing(u);
    setName(u.name);
    setEmail(u.email);
    setPhone(u.phone || "");
    setPassword("");
    setIsAdmin(u.isAdmin);
    setRoleId(u.roleId || "");
    setStatus(u.status);
    setModalOpen(true);
  };

  const openHistory = async (u: UserRecord) => {
    setHistoryUser(u);
    setHistoryOrders([]);
    const res = await fetch(`/api/admin/users/${u.id}`);
    if (res.ok) {
      const d = await res.json();
      setHistoryOrders(d.orders || []);
    }
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      const url = editing ? `/api/admin/users/${editing.id}` : "/api/admin/users";
      const payload = editing
        ? {
            name,
            phone: phone || null,
            isAdmin,
            roleId: isAdmin ? roleId || null : null,
            status,
            ...(password.trim() ? { newPassword: password } : {}),
          }
        : {
            name,
            email,
            phone: phone || null,
            password,
            isAdmin,
            roleId: isAdmin ? roleId || null : null,
            status,
          };

      const res = await fetch(url, {
        method: editing ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Save failed");
      toast({ type: "success", title: editing ? "User updated" : "User created" });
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
    const res = await fetch(`/api/admin/users/${deleteTarget.id}`, { method: "DELETE" });
    const data = await res.json();
    if (!res.ok) {
      toast({ type: "error", title: "Delete failed", description: data.error });
    } else {
      toast({ type: "success", title: "User deleted" });
      await load();
    }
    setDeleteTarget(null);
  };

  const columns: ColumnDef<UserRecord>[] = [
    {
      key: "name",
      header: "User",
      sortable: true,
      cell: (row) => (
        <div>
          <div className="font-medium text-primary text-xs">{row.name}</div>
          <div className="text-[11px] text-muted">{row.email}</div>
        </div>
      ),
    },
    {
      key: "phone",
      header: "Phone",
      cell: (row) => <span className="font-mono text-xs text-secondary">{row.phone || "—"}</span>,
    },
    {
      key: "role",
      header: "Role / Type",
      cell: (row) => (
        <Badge variant={row.isAdmin ? "info" : "neutral"}>
          {row.isAdmin ? row.role?.name || "Admin Staff" : "Customer"}
        </Badge>
      ),
    },
    {
      key: "orders",
      header: "Orders",
      cell: (row) => <span className="font-mono text-xs tabular-nums">{row._count.orders}</span>,
    },
    {
      key: "status",
      header: "Status",
      cell: (row) => (
        <Badge variant={row.status === "ACTIVE" ? "success" : "danger"}>{row.status}</Badge>
      ),
    },
    {
      key: "actions",
      header: "Actions",
      className: "text-right",
      cell: (row) => (
        <div className="inline-flex gap-1">
          <Button variant="ghost" size="icon" onClick={() => openHistory(row)} title="Order History">
            <History className="h-4 w-4" />
          </Button>
          <Button variant="ghost" size="icon" onClick={() => openEdit(row)} title="Edit">
            <Pencil className="h-4 w-4" />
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
      title="Users & Staff"
      description="Manage administrators, POS cashiers, RBAC role assignments, and customer accounts."
      breadcrumbs={[{ label: "Admin", href: "/admin" }, { label: "Users" }]}
      actions={
        <Button size="sm" onClick={openCreate}>
          <Plus className="h-4 w-4" />
          Add User
        </Button>
      }
    >
      <DataTable data={users} columns={columns} loading={loading} />

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? "Edit User" : "Create User"}
        size="md"
        footer={
          <>
            <Button variant="outline" size="sm" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button size="sm" loading={saving} onClick={handleSave}>
              Save User
            </Button>
          </>
        }
      >
        <div className="space-y-3.5">
          <Input label="Full Name" value={name} onChange={(e) => setName(e.target.value)} required />
          <Input
            label="Email Address"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            disabled={Boolean(editing)}
            required
          />
          <Input label="Phone" value={phone} onChange={(e) => setPhone(e.target.value)} />
          <Input
            label={editing ? "Reset Password (Leave blank to keep)" : "Password"}
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
          <Switch checked={isAdmin} onChange={setIsAdmin} label="Admin / Staff Console Access" />
          {isAdmin && (
            <Select
              label="Assigned RBAC Role"
              value={roleId}
              onChange={(e) => setRoleId(e.target.value)}
              options={roles.map((r) => ({ value: r.id, label: r.name }))}
            />
          )}
          <Select
            label="Account Status"
            value={status}
            onChange={(e) => setStatus(e.target.value as typeof status)}
            options={[
              { value: "ACTIVE", label: "Active" },
              { value: "SUSPENDED", label: "Suspended" },
            ]}
          />
        </div>
      </Modal>

      <Drawer
        open={Boolean(historyUser)}
        onClose={() => setHistoryUser(null)}
        title={historyUser ? `${historyUser.name} — Orders` : ""}
        description={historyUser?.email}
      >
        {historyOrders.length === 0 ? (
          <p className="text-xs text-muted">No linked orders found for this account.</p>
        ) : (
          <div className="divide-y divide-border">
            {historyOrders.map((o) => (
              <div key={o.id} className="py-3 flex items-center justify-between">
                <div>
                  <div className="font-mono text-xs font-semibold text-primary">{o.orderNumber}</div>
                  <div className="text-[11px] text-muted">{formatDateTime(o.createdAt)}</div>
                </div>
                <div className="text-right">
                  <div className="text-xs font-semibold text-primary">
                    <CurrencyDisplay amount={o.grandTotal} />
                  </div>
                  <Badge variant="neutral">{o.status}</Badge>
                </div>
              </div>
            ))}
          </div>
        )}
      </Drawer>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        title="Delete User"
        description={`Delete account ${deleteTarget?.email}?`}
        confirmLabel="Delete"
        destructive
      />
    </CrudPageShell>
  );
}
