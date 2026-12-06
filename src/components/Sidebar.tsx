import Link from "next/link";
import { site } from "@/content/site";
import { CupIcon, kofiUrl } from "./KofiButton";
import { SubscribeForm } from "./SubscribeForm";

export function SupportCard() {
  const href = kofiUrl();
  if (!href) return null;
  return (
    <div className="card p-5">
      <h2 className="section-title">Support</h2>
      <p className="mt-3 text-sm text-muted">
        Every coffee buys me a little more time to work on the games.
      </p>
      <a href={href} target="_blank" rel="noreferrer" className="btn btn-primary mt-4 w-full">
        <CupIcon />
        Buy me a coffee
      </a>
    </div>
  );
}

export function Sidebar({ about = true }: { about?: boolean }) {
  return (
    <aside className="space-y-4">
      {about && (
        <div className="card p-5">
          <h2 className="section-title">About</h2>
          <p className="mt-3 leading-relaxed">{site.bio}</p>
          <div className="mt-4 flex flex-wrap gap-2">
            {site.links.map((l) => (
              <a key={l.href} href={l.href} target="_blank" rel="noreferrer"
                className="btn !px-3 !py-1 text-sm">
                {l.label}
              </a>
            ))}
          </div>
        </div>
      )}

      {about && (
        <div className="card p-5">
          <h2 className="section-title">Quests</h2>
          <ul className="mt-3 space-y-4">
            {site.projects.map((p) => (
              <li key={p.title}>
                <div className="flex items-center justify-between gap-3">
                  {p.href ? (
                    <Link href={p.href} className="font-bold text-foreground hover:text-[var(--gold-bright)]">{p.title}</Link>
                  ) : (
                    <span className="font-bold">{p.title}</span>
                  )}
                  <span className="tag shrink-0">{p.status}</span>
                </div>
                <p className="mt-0.5 text-sm text-muted">{p.description}</p>
              </li>
            ))}
          </ul>
        </div>
      )}

      <SubscribeForm />
    </aside>
  );
}
