import { NextRequest, NextResponse } from "next/server";
import { validateCoupon } from "@/services/orders";

export async function POST(req: NextRequest) {
  try {
    const { code, subtotal } = await req.json();
    const result = await validateCoupon(String(code || ""), Number(subtotal || 0));
    return NextResponse.json(result, { status: result.valid ? 200 : 400 });
  } catch {
    return NextResponse.json({ valid: false, discount: 0, message: "Invalid request" }, { status: 400 });
  }
}
