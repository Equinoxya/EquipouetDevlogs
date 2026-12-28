import Link from "next/link";
import type { Mod } from "@/content/mods";
import { getMeters, modPath, percent } from "@/lib/mods";

// Slim banner on the home page that leads to a mod's progress page.
export function ModBanner({ mod }: { mod: Mod }) {
  return (
    <Link href={modPath(mod)} className="card card-link group flex overflow-hidden transition-colors">
      <div className="w-28 shrink-0 overflow-hidden border-r border-border sm:w-52">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={mod.image} alt="" className="h-full w-full object-cover object-[center_25%]" />
      </div>
      <div className="min-w-0 flex-1 p-4 sm:p-5">
        <p className="font-display text-xl font-bold leading-snug text-[var(--gold-bright)]">{mod.title}</p>
        <p className="mt-0.5">See how far along the mod is</p>
        <ul className="mt-2 flex flex-wrap gap-x-4 gap-y-0.5 text-sm text-muted">
          {getMeters(mod).map((m) => (
            <li key={m.name}>{m.name} <span className="font-bold lining-nums text-foreground">{percent(m)}%</span></li>
          ))}
        </ul>
      </div>
      <span aria-hidden className="hidden items-center pr-6 text-2xl text-[var(--gold)] sm:flex">→</span>
    </Link>
  );
}
