import { SignJWT, jwtVerify } from "jose";
import bcrypt from "bcryptjs";
import { cookies } from "next/headers";
import { prisma } from "@/lib/prisma";

export const AUTH_COOKIE_NAME = "voltgear_token";

function getJwtSecretKey(): Uint8Array {
  const secret = process.env.JWT_SECRET || "voltgear-dev-fallback-secret-key-2026";
  return new TextEncoder().encode(secret);
}

export interface JwtPayload {
  sub: string;
  email: string;
  name: string;
  isAdmin: boolean;
  roleSlug: string | null;
}

export async function signAuthToken(payload: JwtPayload, ttlHours = 168): Promise<string> {
  return new SignJWT({ ...payload })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime(`${ttlHours}h`)
    .sign(getJwtSecretKey());
}

export async function verifyAuthToken(token: string): Promise<JwtPayload | null> {
  try {
    const { payload } = await jwtVerify(token, getJwtSecretKey());
    if (!payload.sub || typeof payload.email !== "string") return null;
    return {
      sub: String(payload.sub),
      email: String(payload.email),
      name: String(payload.name ?? ""),
      isAdmin: Boolean(payload.isAdmin),
      roleSlug: payload.roleSlug ? String(payload.roleSlug) : null,
    };
  } catch {
    return null;
  }
}

export async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, 10);
}

export async function verifyPassword(password: string, hash: string): Promise<boolean> {
  return bcrypt.compare(password, hash);
}

export interface AuthenticatedUser {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  avatar: string | null;
  isAdmin: boolean;
  status: string;
  address: string | null;
  city: string | null;
  role: {
    id: string;
    name: string;
    slug: string;
    permissions: Array<{
      module: string;
      canRead: boolean;
      canCreate: boolean;
      canUpdate: boolean;
      canDelete: boolean;
    }>;
  } | null;
}

export async function getSessionPayload(): Promise<JwtPayload | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(AUTH_COOKIE_NAME)?.value;
  if (!token) return null;
  return verifyAuthToken(token);
}

export async function getCurrentUser(): Promise<AuthenticatedUser | null> {
  const payload = await getSessionPayload();
  if (!payload) return null;

  const user = await prisma.user.findUnique({
    where: { id: payload.sub },
    select: {
      id: true,
      name: true,
      email: true,
      phone: true,
      avatar: true,
      isAdmin: true,
      status: true,
      address: true,
      city: true,
      role: {
        select: {
          id: true,
          name: true,
          slug: true,
          permissions: {
            select: {
              module: true,
              canRead: true,
              canCreate: true,
              canUpdate: true,
              canDelete: true,
            },
          },
        },
      },
    },
  });

  if (!user || user.status !== "ACTIVE") return null;
  return user;
}
