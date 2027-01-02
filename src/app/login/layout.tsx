import type { Metadata } from "next";

export const metadata: Metadata = { title: "Sign in", robots: { index: false, follow: false }, referrer: "no-referrer" };

export default function LoginLayout({ children }: LayoutProps<"/login">) {
  return children;
}
