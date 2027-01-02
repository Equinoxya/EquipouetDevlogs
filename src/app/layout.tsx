import type { Metadata } from "next";
import Link from "next/link";
import { Alegreya_Sans, Cinzel } from "next/font/google";
import { site } from "@/content/site";
import { siteUrl } from "@/lib/posts";
import { Avatar } from "@/components/Avatar";
import { KofiButton } from "@/components/KofiButton";
import "./globals.css";

const body = Alegreya_Sans({ variable: "--font-body", subsets: ["latin"], weight: ["400", "500", "700", "800"], style: ["normal", "italic"] });
const display = Cinzel({ variable: "--font-display", subsets: ["latin"], weight: ["600", "700"] });

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl()),
  title: { default: site.tabTitle, template: `%s · ${site.name}` },
  description: site.tagline,
  alternates: { types: { "application/rss+xml": "/rss.xml" } },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${body.variable} ${display.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col font-sans">
        <header className="sticky top-0 z-10 border-b border-border bg-[var(--background)]/85 backdrop-blur">
          <nav className="mx-auto flex max-w-5xl items-center gap-5 px-4 py-2.5">
            <Link href="/" className="font-display flex items-center gap-2.5 font-bold uppercase tracking-[0.1em] text-[var(--gold-bright)]">
              <Avatar size={32} className="border border-[var(--gold)]" />
              {site.name}
            </Link>
            <Link href="/mods" className="ml-auto hidden text-sm font-bold uppercase tracking-[0.12em] text-muted hover:text-foreground sm:block">Mods</Link>
            <Link href="/devlog" className="hidden text-sm font-bold uppercase tracking-[0.12em] text-muted hover:text-foreground sm:block">Devlog</Link>
            <Link href="/guides" className="hidden text-sm font-bold uppercase tracking-[0.12em] text-muted hover:text-foreground sm:block">Guides</Link>
            <a href="/rss.xml" className="hidden text-sm font-bold uppercase tracking-[0.12em] text-muted hover:text-foreground sm:block">RSS</a>
            <KofiButton label="Support" className="ml-auto !px-4 !py-2 text-sm sm:ml-0" />
          </nav>
        </header>
        <main className="flex-1">{children}</main>
        <footer className="mt-16 border-t border-border bg-card">
          <div className="h-px bg-gradient-to-r from-transparent via-[var(--gold)]/50 to-transparent" />
          <div className="mx-auto flex max-w-5xl flex-wrap items-center gap-x-6 gap-y-2 px-4 py-6 text-sm">
            <span className="font-display font-bold uppercase tracking-[0.1em] text-[var(--gold-bright)]">{site.name}</span>
            {site.links.map((l) => (
              <a key={l.href} href={l.href} target="_blank" rel="noreferrer" className="font-semibold text-muted hover:text-foreground">
                {l.label}
              </a>
            ))}
            <a href="/rss.xml" className="font-semibold text-muted hover:text-foreground">RSS</a>
            <span className="flex gap-x-6 sm:ml-auto">
              <Link href="/privacy" className="text-muted hover:text-foreground">Privacy</Link>
              <Link href="/legal" className="text-muted hover:text-foreground">Legal notice</Link>
              <Link href="/login" className="text-muted hover:text-foreground">Sign in</Link>
            </span>
          </div>
        </footer>
      </body>
    </html>
  );
}
