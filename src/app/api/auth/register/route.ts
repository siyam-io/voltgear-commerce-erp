import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { AUTH_COOKIE_NAME, hashPassword, signAuthToken } from "@/lib/auth";
import { getSiteSettings } from "@/lib/settings";

const registerSchema = z.object({
  name: z.string().min(2).max(100),
  email: z.string().email(),
  phone: z.string().min(6).max(25).optional(),
  password: z.string().min(6).max(100),
});

export async function POST(req: NextRequest) {
  try {
    const settings = await getSiteSettings();
    if (!settings.auth.allowRegistration) {
      return NextResponse.json(
        { error: "Customer registration is currently disabled by store administrator" },
        { status: 403 }
      );
    }

    const body = await req.json();
    const parsed = registerSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid registration details" },
        { status: 400 }
      );
    }

    if (parsed.data.password.length < settings.auth.minPasswordLength) {
      return NextResponse.json(
        { error: `Password must be at least ${settings.auth.minPasswordLength} characters` },
        { status: 400 }
      );
    }

    const email = parsed.data.email.toLowerCase().trim();
    const existing = await prisma.user.findUnique({ where: { email } });
    if (existing) {
      return NextResponse.json({ error: "An account with this email already exists" }, { status: 409 });
    }

    const passwordHash = await hashPassword(parsed.data.password);
    const user = await prisma.user.create({
      data: {
        name: parsed.data.name.trim(),
        email,
        phone: parsed.data.phone?.trim() || null,
        passwordHash,
        isAdmin: false,
        status: "ACTIVE",
      },
    });

    const token = await signAuthToken(
      {
        sub: user.id,
        email: user.email,
        name: user.name,
        isAdmin: false,
        roleSlug: null,
      },
      settings.auth.jwtTtlHours || 168
    );

    const response = NextResponse.json(
      {
        user: {
          id: user.id,
          name: user.name,
          email: user.email,
          phone: user.phone,
          isAdmin: false,
        },
      },
      { status: 201 }
    );

    response.cookies.set(AUTH_COOKIE_NAME, token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
      maxAge: (settings.auth.jwtTtlHours || 168) * 3600,
    });

    return response;
  } catch (err) {
    console.error("[POST /api/auth/register]", err);
    return NextResponse.json({ error: "Registration failed" }, { status: 500 });
  }
}
