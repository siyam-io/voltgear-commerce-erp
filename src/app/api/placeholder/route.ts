import { NextRequest, NextResponse } from "next/server";

function escapeXml(str: string): string {
  return str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const title = escapeXml((searchParams.get("title") || "VoltGear Hardware").slice(0, 34));
  const sub = escapeXml((searchParams.get("sub") || "Precision Mobile Power").slice(0, 42));
  const rawAccent = (searchParams.get("accent") || "111827").replace(/[^a-fA-F0-9]/g, "");
  const accent = rawAccent.length === 6 ? `#${rawAccent}` : "#111827";

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="800" height="600" viewBox="0 0 800 600">
  <defs>
    <pattern id="grid" width="32" height="32" patternUnits="userSpaceOnUse">
      <path d="M 32 0 L 0 0 0 32" fill="none" stroke="#e2e8f0" stroke-width="1"/>
    </pattern>
  </defs>
  <rect width="800" height="600" fill="#f8f9fb"/>
  <rect width="800" height="600" fill="url(#grid)" opacity="0.65"/>
  <rect x="48" y="48" width="704" height="504" rx="8" fill="#ffffff" stroke="#cbd5e1" stroke-width="1.5"/>
  <rect x="48" y="48" width="704" height="6" fill="${accent}"/>
  <g transform="translate(310, 155)">
    <rect x="0" y="0" width="180" height="180" rx="14" fill="#f1f3f6" stroke="#cbd5e1" stroke-width="1.5"/>
    <rect x="34" y="34" width="112" height="112" rx="8" fill="#ffffff" stroke="${accent}" stroke-width="2"/>
    <circle cx="90" cy="76" r="16" fill="none" stroke="${accent}" stroke-width="2"/>
    <rect x="64" y="108" width="52" height="12" rx="6" fill="${accent}"/>
    <line x1="76" y1="76" x2="104" y2="76" stroke="${accent}" stroke-width="2"/>
    <line x1="90" y1="62" x2="90" y2="90" stroke="${accent}" stroke-width="2"/>
  </g>
  <text x="400" y="395" text-anchor="middle" font-family="Inter, -apple-system, sans-serif" font-size="28" font-weight="600" fill="#0f172a" letter-spacing="-0.02em">${title}</text>
  <text x="400" y="432" text-anchor="middle" font-family="ui-monospace, Menlo, monospace" font-size="14" fill="#64748b" letter-spacing="0.06em">${sub.toUpperCase()}</text>
  <line x1="280" y1="468" x2="520" y2="468" stroke="#e2e8f0" stroke-width="1"/>
  <text x="400" y="502" text-anchor="middle" font-family="ui-monospace, Menlo, monospace" font-size="11" fill="#94a3b8" letter-spacing="0.14em">VOLTGEAR // CERTIFIED HARDWARE SPEC</text>
</svg>`;

  return new NextResponse(svg, {
    headers: {
      "Content-Type": "image/svg+xml",
      "Cache-Control": "public, max-age=86400",
    },
  });
}
