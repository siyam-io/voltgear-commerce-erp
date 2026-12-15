import { NextResponse } from "next/server";
import { getPublicSiteConfig } from "@/lib/settings";

export const dynamic = "force-dynamic";

export async function GET() {
  const config = await getPublicSiteConfig();
  return NextResponse.json(config);
}
