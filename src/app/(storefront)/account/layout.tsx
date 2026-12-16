import type { Metadata } from "next";
import { buildMetadata } from "@/lib/seo";

export async function generateMetadata(): Promise<Metadata> {
  return buildMetadata({ title: "My Account", path: "/account", noIndex: true });
}

export default function AccountLayout({ children }: { children: React.ReactNode }) {
  return children;
}
