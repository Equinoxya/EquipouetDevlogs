import Link from "next/link";
import { site } from "@/content/site";
import { Avatar } from "./Avatar";
import { KofiButton } from "./KofiButton";

const tabs = [
  { href: "/", label: "Home" },
  { href: "/devlog", label: "Devlog" },
] as const;

export function ProfileHeader({ active }: { active: "/" | "/devlog" }) {
  return (
    <section className="bg-card border-b border-border">
      <div
        className="h-40 bg-banner bg-cover bg-center sm:h-60"
        style={site.banner ? { backgroundImage: `url(${site.banner})` } : undefined}
      />
      <div className="mx-auto max-w-5xl px-4 text-center">
        <Avatar size={112} className="-mt-14 border-4 border-[var(--card)]" />
        <h1 className="mt-3 text-3xl font-black tracking-tight sm:text-4xl">{site.name}</h1>
        <p className="mx-auto mt-1 max-w-xl text-lg text-muted">{site.tagline}</p>
        <div className="mt-5 flex flex-wrap justify-center gap-3">
          <KofiButton />
          <a href="#subscribe" className="btn">Get posts by email</a>
        </div>
        <nav className="mt-6 flex justify-center gap-8" aria-label="Sections">
          {tabs.map((t) => (
            <Link
              key={t.href}
              href={t.href}
              aria-current={active === t.href ? "page" : undefined}
              className={`border-b-[3px] pb-3 font-bold ${
                active === t.href ? "border-accent text-foreground" : "border-transparent text-muted hover:text-foreground"
              }`}
            >
              {t.label}
            </Link>
          ))}
        </nav>
      </div>
    </section>
  );
}
