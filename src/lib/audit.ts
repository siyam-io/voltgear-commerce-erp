import { NextRequest } from "next/server";
import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";

export type AuditAction =
  | "CREATE"
  | "UPDATE"
  | "DELETE"
  | "STATUS_CHANGE"
  | "STOCK_ADJUST"
  | "LOGIN";

interface LogAuditInput {
  actorId?: string | null;
  actorName: string;
  actorEmail?: string | null;
  action: AuditAction;
  module: string;
  entityId?: string | null;
  summary: string;
  before?: unknown;
  after?: unknown;
  req?: NextRequest | Request;
}

function toJsonValue(val: unknown): Prisma.InputJsonValue | typeof Prisma.JsonNull | undefined {
  if (val === undefined) return undefined;
  if (val === null) return Prisma.JsonNull;
  try {
    return JSON.parse(JSON.stringify(val)) as Prisma.InputJsonValue;
  } catch {
    return undefined;
  }
}

export async function logAudit(input: LogAuditInput): Promise<void> {
  try {
    let ipAddress: string | null = null;
    let userAgent: string | null = null;

    if (input.req) {
      const forwarded = input.req.headers.get("x-forwarded-for");
      ipAddress = forwarded ? forwarded.split(",")[0]?.trim() ?? null : input.req.headers.get("x-real-ip");
      userAgent = input.req.headers.get("user-agent");
    }

    await prisma.auditLog.create({
      data: {
        actorId: input.actorId ?? null,
        actorName: input.actorName,
        actorEmail: input.actorEmail ?? null,
        action: input.action,
        module: input.module,
        entityId: input.entityId ?? null,
        summary: input.summary,
        beforeJson: toJsonValue(input.before),
        afterJson: toJsonValue(input.after),
        ipAddress,
        userAgent,
      },
    });
  } catch (err) {
    console.error("[AuditLog] Failed to record audit entry:", err);
  }
}
