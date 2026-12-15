import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requirePermission } from "@/lib/rbac";

export async function GET(req: NextRequest) {
  const auth = await requirePermission("audit_logs", "read");
  if ("error" in auth) return auth.error;

  const { searchParams } = new URL(req.url);
  const action = searchParams.get("action");
  const mod = searchParams.get("module");

  const logs = await prisma.auditLog.findMany({
    where: {
      ...(action && action !== "ALL" ? { action } : {}),
      ...(mod && mod !== "ALL" ? { module: mod } : {}),
    },
    orderBy: { createdAt: "desc" },
    take: 250,
  });

  return NextResponse.json({ logs });
}
