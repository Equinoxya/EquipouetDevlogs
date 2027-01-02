import type { Metadata } from "next";

export const metadata: Metadata = { title: "Translate", robots: { index: false, follow: false } };

export default function TranslateLayout({ children }: LayoutProps<"/translate">) {
  return children;
}
