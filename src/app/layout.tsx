import type { Metadata } from "next";
import Link from "next/link";
import { Nunito } from "next/font/google";
import { site } from "@/content/site";
import { siteUrl } from "@/lib/posts";
import { Avatar } from "@/components/Avatar";
import { KofiButton } from "@/components/KofiButton";
import "./globals.css";

const nunito = Nunito({ variable: "--font-nunito", subsets: ["latin"] });

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl()),
  title: { default: site.name, template: `%s · ${site.name}` },
  description: site.tagline,
  alternates: { types: { "application/rss+xml": "/rss.xml" } },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${nunito.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col font-sans">
        <header className="sticky top-0 z-10 border-b border-border bg-card/90 backdrop-blur">
          <nav className="mx-auto flex max-w-5xl items-center gap-5 px-4 py-2.5">
            <Link href="/" className="flex items-center gap-2.5 font-black">
              <Avatar size={32} />
              {site.name}
            </Link>
            <Link href="/devlog" className="ml-auto hidden font-bold text-muted hover:text-foreground sm:block">Devlog</Link>
            <Link href="/guides" className="hidden font-bold text-muted hover:text-foreground sm:block">Guides</Link>
            <a href="/rss.xml" className="hidden font-bold text-muted hover:text-foreground sm:block">RSS</a>
            <KofiButton label="Support" className="ml-auto !px-4 !py-2 text-sm sm:ml-0" />
          </nav>
        </header>
        <main className="flex-1">{children}</main>
        <footer className="mt-16 border-t border-border bg-card">
          <div className="mx-auto flex max-w-5xl flex-wrap items-center gap-x-6 gap-y-2 px-4 py-6 text-sm">
            <span className="font-black">{site.name}</span>
            {site.links.map((l) => (
              <a key={l.href} href={l.href} target="_blank" rel="noreferrer" className="font-semibold text-muted hover:text-foreground">
                {l.label}
              </a>
            ))}
            <a href="/rss.xml" className="font-semibold text-muted hover:text-foreground">RSS</a>
            <span className="flex gap-x-6 sm:ml-auto">
              <Link href="/privacy" className="text-muted hover:text-foreground">Privacy</Link>
              <Link href="/legal" className="text-muted hover:text-foreground">Legal notice</Link>
            </span>
          </div>
        </footer>
      </body>
    </html>
  );
}
