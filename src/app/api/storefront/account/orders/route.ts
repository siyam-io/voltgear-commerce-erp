import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";

export const dynamic = "force-dynamic";

export async function GET() {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const orders = await prisma.order.findMany({
    where: {
      OR: [
        { customerId: user.id },
        { customerEmail: { equals: user.email, mode: "insensitive" } },
      ],
    },
    orderBy: { createdAt: "desc" },
    include: {
      items: true,
      statusHistory: { orderBy: { createdAt: "desc" }, take: 3 },
    },
  });

  return NextResponse.json({ orders });
}
