import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getCurrentUser, hashPassword, verifyPassword } from "@/lib/auth";
import { logAudit } from "@/lib/audit";

const profileSchema = z.object({
  name: z.string().min(2),
  email: z.string().email(),
  phone: z.string().optional().nullable(),
  avatar: z.string().optional().nullable(),
  currentPassword: z.string().optional(),
  newPassword: z.string().min(6).optional(),
});

export async function PATCH(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    const body = await req.json();
    const parsed = profileSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Invalid profile data" }, { status: 400 });
    }
    const d = parsed.data;
    const dbUser = await prisma.user.findUnique({ where: { id: user.id } });
    if (!dbUser) return NextResponse.json({ error: "User not found" }, { status: 404 });

    let passwordHash: string | undefined;
    if (d.newPassword) {
      if (!d.currentPassword) {
        return NextResponse.json({ error: "Current password is required to set a new password" }, { status: 400 });
      }
      const valid = await verifyPassword(d.currentPassword, dbUser.passwordHash);
      if (!valid) {
        return NextResponse.json({ error: "Current password is incorrect" }, { status: 400 });
      }
      passwordHash = await hashPassword(d.newPassword);
    }

    const updated = await prisma.user.update({
      where: { id: user.id },
      data: {
        name: d.name.trim(),
        email: d.email.toLowerCase().trim(),
        phone: d.phone || null,
        avatar: d.avatar || null,
        ...(passwordHash ? { passwordHash } : {}),
      },
      select: { id: true, name: true, email: true, phone: true, avatar: true },
    });

    await logAudit({
      actorId: user.id,
      actorName: updated.name,
      actorEmail: updated.email,
      action: "UPDATE",
      module: "profile",
      entityId: user.id,
      summary: `Updated own admin profile${passwordHash ? " and password" : ""}`,
      req,
    });

    return NextResponse.json({ user: updated });
  } catch {
    return NextResponse.json({ error: "Failed to update profile" }, { status: 400 });
  }
}
