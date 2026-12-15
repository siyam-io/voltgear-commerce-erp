"use client";

import React, { useEffect, useState } from "react";
import { CrudPageShell } from "@/components/shared/CrudPageShell";
import { Button, Input, FileUpload, useToast } from "@/components/ui";

export default function AdminProfilePage() {
  const { toast } = useToast();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [avatar, setAvatar] = useState("");
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    fetch("/api/auth/me", { cache: "no-store" })
      .then((r) => r.json())
      .then((d) => {
        if (d.user) {
          setName(d.user.name || "");
          setEmail(d.user.email || "");
          setPhone(d.user.phone || "");
          setAvatar(d.user.avatar || "");
        }
      });
  }, []);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch("/api/admin/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          email,
          phone: phone || null,
          avatar: avatar || null,
          ...(newPassword ? { currentPassword, newPassword } : {}),
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Update failed");
      setCurrentPassword("");
      setNewPassword("");
      toast({ type: "success", title: "Profile updated" });
    } catch (err) {
      toast({ type: "error", title: "Update failed", description: err instanceof Error ? err.message : "Error" });
    } finally {
      setSaving(false);
    }
  };

  return (
    <CrudPageShell
      title="Profile Settings"
      description="Update your personal administrator details and credentials."
      breadcrumbs={[{ label: "Admin", href: "/admin" }, { label: "Profile" }]}
    >
      <form
        onSubmit={handleSave}
        className="max-w-2xl rounded-lg border border-border bg-surface p-5 shadow-xs space-y-5"
      >
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Input label="Full Name" value={name} onChange={(e) => setName(e.target.value)} required />
          <Input label="Email Address" type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
          <Input label="Phone Number" value={phone} onChange={(e) => setPhone(e.target.value)} />
        </div>
        <FileUpload
          label="Profile Avatar"
          value={avatar}
          onChange={setAvatar}
          preset="avatar"
          folder="voltgear/avatars"
        />

        <div className="border-t border-border pt-4 space-y-3">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-secondary">
            Change Password
          </h3>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Input
              label="Current Password"
              type="password"
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
            />
            <Input
              label="New Password"
              type="password"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
            />
          </div>
        </div>

        <div className="flex justify-end">
          <Button type="submit" loading={saving}>
            Save Profile
          </Button>
        </div>
      </form>
    </CrudPageShell>
  );
}
