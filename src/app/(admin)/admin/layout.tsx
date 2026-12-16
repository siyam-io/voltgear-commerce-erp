import React from "react";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { buildMetadata } from "@/lib/seo";
import { AdminShell } from "@/components/admin/AdminShell";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  return buildMetadata({
    title: "Admin Console",
    description: "Store operations, inventory, and POS console.",
    path: "/admin",
    noIndex: true,
  });
}

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const user = await getCurrentUser();
  if (!user || !user.isAdmin) {
    redirect("/login?redirect=/admin");
  }
  return <AdminShell user={user}>{children}</AdminShell>;
}
