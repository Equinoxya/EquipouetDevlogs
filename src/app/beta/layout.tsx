import type { Metadata } from "next";

export const metadata: Metadata = { title: "Beta", robots: { index: false, follow: false } };

export default function BetaLayout({ children }: LayoutProps<"/beta">) {
  return children;
}
