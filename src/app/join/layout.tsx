import type { Metadata } from "next";

// The address of the page is a secret: never sent to other sites.
export const metadata: Metadata = { title: "Invitation", robots: { index: false, follow: false }, referrer: "no-referrer" };

export default function JoinLayout({ children }: LayoutProps<"/join">) {
  return <div className="card mx-auto my-12 max-w-md space-y-5 p-8">{children}</div>;
}
