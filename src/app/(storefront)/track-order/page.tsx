import React, { Suspense } from "react";
import type { Metadata } from "next";
import { buildMetadata } from "@/lib/seo";
import { buildBreadcrumbSchema } from "@/lib/structured-data";
import { JsonLd } from "@/components/shared/JsonLd";
import { TrackOrderClient } from "@/components/storefront/TrackOrderClient";

export async function generateMetadata(): Promise<Metadata> {
  return buildMetadata({
    title: "Track Your Order",
    description:
      "Check live delivery status, courier tracking code, and order milestones using your order number and phone number.",
    path: "/track-order",
  });
}

export default function TrackOrderPage() {
  const breadcrumbSchema = buildBreadcrumbSchema([
    { name: "Home", url: "/" },
    { name: "Track Order", url: "/track-order" },
  ]);

  return (
    <>
      <JsonLd data={breadcrumbSchema} />
      <Suspense
        fallback={
          <div className="mx-auto max-w-4xl px-4 py-8 text-xs text-muted">Loading...</div>
        }
      >
        <TrackOrderClient />
      </Suspense>
    </>
  );
}
