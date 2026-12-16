import React from "react";
import { prisma } from "@/lib/prisma";
import { getSessionPayload } from "@/lib/auth";
import { cachedQuery, CACHE_TAGS } from "@/lib/cache";
import { StorefrontShell } from "@/components/storefront/StorefrontShell";

export const dynamic = "force-dynamic";

export default async function StorefrontLayout({ children }: { children: React.ReactNode }) {
  const [shellData, session] = await Promise.all([
    cachedQuery(
      "storefront:shell",
      60_000,
      async () => {
        const now = new Date();
        const [categories, activeFlash] = await Promise.all([
          prisma.category.findMany({
            where: { isActive: true, parentId: null },
            orderBy: { sortOrder: "asc" },
            select: { id: true, name: true, slug: true },
          }),
          prisma.flashSale.findFirst({
            where: { isActive: true, startAt: { lte: now }, endAt: { gte: now } },
            select: { title: true },
          }),
        ]);
        return { categories, activeFlashTitle: activeFlash?.title ?? null };
      },
      [CACHE_TAGS.categories, CACHE_TAGS.flashSales]
    ),
    getSessionPayload(),
  ]);

  const initialUser = session
    ? {
        id: session.sub,
        name: session.name,
        email: session.email,
        avatar: null,
        isAdmin: session.isAdmin,
      }
    : null;

  return (
    <StorefrontShell
      categories={shellData.categories}
      activeFlashTitle={shellData.activeFlashTitle}
      initialUser={initialUser}
    >
      {children}
    </StorefrontShell>
  );
}
