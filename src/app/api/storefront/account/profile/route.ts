import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getCurrentUser, hashPassword, verifyPassword } from "@/lib/auth";
import { getSiteSettings } from "@/lib/settings";

const updateProfileSchema = z.object({
  name: z.string().min(2).max(100),
  phone: z.string().max(25).optional().nullable(),
  address: z.string().max(300).optional().nullable(),
  city: z.string().max(80).optional().nullable(),
  avatar: z.string().optional().nullable(),
  currentPassword: z.string().optional(),
  newPassword: z.string().optional(),
});

export async function PATCH(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Please sign in to update your profile" }, { status: 401 });
  }

  try {
    const body = await req.json();
    const parsed = updateProfileSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid profile details" },
        { status: 400 }
      );
    }

    const d = parsed.data;
    const dbUser = await prisma.user.findUnique({ where: { id: user.id } });
    if (!dbUser) return NextResponse.json({ error: "Account not found" }, { status: 404 });

    let passwordHash: string | undefined;
    if (d.newPassword && d.newPassword.trim()) {
      const settings = await getSiteSettings();
      if (d.newPassword.length < settings.auth.minPasswordLength) {
        return NextResponse.json(
          { error: `New password must be at least ${settings.auth.minPasswordLength} characters` },
          { status: 400 }
        );
      }
      if (!d.currentPassword) {
        return NextResponse.json(
          { error: "Current password is required to change your password" },
          { status: 400 }
        );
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
        phone: d.phone?.trim() || null,
        address: d.address?.trim() || null,
        city: d.city?.trim() || null,
        avatar: d.avatar?.trim() || null,
        ...(passwordHash ? { passwordHash } : {}),
      },
      select: {
        id: true,
        name: true,
        email: true,
        phone: true,
        address: true,
        city: true,
        avatar: true,
        isAdmin: true,
      },
    });

    return NextResponse.json({ user: updated });
  } catch (err) {
    console.error("[PATCH /api/storefront/account/profile]", err);
    return NextResponse.json({ error: "Failed to update profile" }, { status: 400 });
  }
}
