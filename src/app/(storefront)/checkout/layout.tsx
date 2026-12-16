import type { Metadata } from "next";
import { buildMetadata } from "@/lib/seo";

export async function generateMetadata(): Promise<Metadata> {
  return buildMetadata({ title: "Checkout", path: "/checkout", noIndex: true });
}

export default function CheckoutLayout({ children }: { children: React.ReactNode }) {
  return children;
}
