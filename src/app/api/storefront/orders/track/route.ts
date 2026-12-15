import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const orderNumber = searchParams.get("orderNumber")?.trim();
  const phone = searchParams.get("phone")?.trim();

  if (!orderNumber || !phone) {
    return NextResponse.json(
      { error: "Order number and phone number are required" },
      { status: 400 }
    );
  }

  const normalizedPhone = phone.replace(/[^0-9]/g, "").slice(-8);

  const order = await prisma.order.findFirst({
    where: {
      orderNumber: { equals: orderNumber, mode: "insensitive" },
    },
    include: {
      items: true,
      statusHistory: { orderBy: { createdAt: "asc" } },
    },
  });

  if (!order) {
    return NextResponse.json({ error: "No order found matching those details" }, { status: 404 });
  }

  const orderPhoneDigits = order.customerPhone.replace(/[^0-9]/g, "");
  if (normalizedPhone.length >= 6 && !orderPhoneDigits.includes(normalizedPhone)) {
    return NextResponse.json({ error: "Phone number does not match this order" }, { status: 404 });
  }

  return NextResponse.json({ order });
}
