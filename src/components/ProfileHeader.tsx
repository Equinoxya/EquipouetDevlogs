import Link from "next/link";
import { site } from "@/content/site";
import { Avatar } from "./Avatar";

const tabs = [
  { href: "/", label: "Home" },
  { href: "/mods", label: "Mods" },
  { href: "/devlog", label: "Devlog" },
  { href: "/guides", label: "Guides" },
] as const;

export function ProfileHeader({ active }: { active: (typeof tabs)[number]["href"] }) {
  return (
    <section className="relative border-b border-border">
      <div
        className="relative h-56 bg-banner bg-cover sm:h-[clamp(20rem,31vw,36rem)]"
        style={site.banner ? { backgroundImage: `url(${site.banner})`, backgroundPosition: "center 8%" } : undefined}
      >
        <div className="absolute inset-0 bg-gradient-to-b from-black/10 via-black/20 to-[var(--background)]" />
      </div>
      <div className="relative mx-auto max-w-5xl px-4 text-center">
        <Avatar size={112} className="-mt-16 border-2 border-[var(--gold)] shadow-[0_0_0_4px_var(--background),0_0_30px_rgb(200_162_90/0.25)]" />
        <h1 className="mt-4 text-3xl font-bold uppercase tracking-[0.08em] text-[var(--gold-bright)] sm:text-5xl">{site.name}</h1>
        <p className="mx-auto mt-2 max-w-xl text-lg italic text-muted">{site.tagline}</p>
        <div className="mt-5 flex flex-wrap justify-center gap-3">
          <a href="#subscribe" className="btn">Get posts by email</a>
        </div>
        <nav className="mt-8 flex justify-center gap-6 sm:gap-12" aria-label="Sections">
          {tabs.map((t) => (
            <Link
              key={t.href}
              href={t.href}
              aria-current={active === t.href ? "page" : undefined}
              className={`font-display border-b-2 pb-3 text-sm font-bold uppercase tracking-[0.15em] ${
                active === t.href
                  ? "border-[var(--gold)] text-[var(--gold-bright)]"
                  : "border-transparent text-muted hover:text-foreground"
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
