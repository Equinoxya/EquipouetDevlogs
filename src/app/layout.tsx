import type { Metadata } from "next";
import Link from "next/link";
import { site } from "@/content/site";
import { siteUrl } from "@/lib/posts";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl()),
  title: { default: site.name, template: `%s · ${site.name}` },
  description: site.tagline,
  alternates: { types: { "application/rss+xml": "/rss.xml" } },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className="h-full">
      <body className="flex min-h-full flex-col">
        <div className="mx-auto w-full max-w-[40rem] flex-1 px-4 py-6">
          <nav className="flex flex-wrap gap-x-4">
            <Link href="/">home</Link>
            <Link href="/devlog">devlog</Link>
            <a href="/rss.xml">rss</a>
          </nav>
          <main className="mt-8">{children}</main>
        </div>
        <footer className="mx-auto w-full max-w-[40rem] px-4 pb-8">
          <hr />
          <p className="mt-3 text-sm">
            Elsewhere:{" "}
            {site.links.map((l, i) => (
              <span key={l.href}>
                {i > 0 && ", "}
                <a href={l.href} target="_blank" rel="noreferrer">{l.label}</a>
              </span>
            ))}
            .
          </p>
        </footer>
      </body>
    </html>
  );
}
