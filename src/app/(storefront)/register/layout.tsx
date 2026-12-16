import type { Metadata } from "next";
import { buildMetadata } from "@/lib/seo";

export async function generateMetadata(): Promise<Metadata> {
  return buildMetadata({ title: "Create Account", path: "/register", noIndex: true });
}

export default function RegisterLayout({ children }: { children: React.ReactNode }) {
  return children;
}
