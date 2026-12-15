import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { AUTH_COOKIE_NAME, signAuthToken, verifyPassword } from "@/lib/auth";
import { getSiteSettings } from "@/lib/settings";
import { logAudit } from "@/lib/audit";

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
});

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const parsed = loginSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid email or password format" }, { status: 400 });
    }

    const user = await prisma.user.findUnique({
      where: { email: parsed.data.email.toLowerCase().trim() },
      include: {
        role: {
          include: { permissions: true },
        },
      },
    });

    if (!user || user.status !== "ACTIVE") {
      return NextResponse.json({ error: "Invalid credentials or account suspended" }, { status: 401 });
    }

    const valid = await verifyPassword(parsed.data.password, user.passwordHash);
    if (!valid) {
      return NextResponse.json({ error: "Invalid email or password" }, { status: 401 });
    }

    const settings = await getSiteSettings();
    const token = await signAuthToken(
      {
        sub: user.id,
        email: user.email,
        name: user.name,
        isAdmin: user.isAdmin,
        roleSlug: user.role?.slug ?? null,
      },
      settings.auth.jwtTtlHours || 168
    );

    await prisma.user.update({
      where: { id: user.id },
      data: { lastLoginAt: new Date() },
    });

    if (user.isAdmin) {
      await logAudit({
        actorId: user.id,
        actorName: user.name,
        actorEmail: user.email,
        action: "LOGIN",
        module: "auth",
        entityId: user.id,
        summary: `${user.name} signed in to admin workspace`,
        req,
      });
    }

    const response = NextResponse.json({
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        phone: user.phone,
        isAdmin: user.isAdmin,
        role: user.role
          ? {
              id: user.role.id,
              name: user.role.name,
              slug: user.role.slug,
              permissions: user.role.permissions,
            }
          : null,
      },
    });

    response.cookies.set(AUTH_COOKIE_NAME, token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
      maxAge: (settings.auth.jwtTtlHours || 168) * 3600,
    });

    return response;
  } catch (err) {
    console.error("[POST /api/auth/login]", err);
    return NextResponse.json({ error: "Login failed" }, { status: 500 });
  }
}
