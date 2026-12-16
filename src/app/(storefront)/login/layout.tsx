import type { Metadata } from "next";
import { buildMetadata } from "@/lib/seo";

export async function generateMetadata(): Promise<Metadata> {
  return buildMetadata({ title: "Sign In", path: "/login", noIndex: true });
}

export default function LoginLayout({ children }: { children: React.ReactNode }) {
  return children;
}
