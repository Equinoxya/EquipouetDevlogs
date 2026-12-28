import type { Metadata } from "next";
import Link from "next/link";
import { mods } from "@/content/mods";
import { getMeters, modPath } from "@/lib/mods";

export const metadata: Metadata = {
  title: "Mods",
  description: "The Baldur's Gate 3 mods I'm making, and how far along they are.",
};

export default function ModsPage() {
  return (
    <div className="mx-auto max-w-5xl space-y-10 px-4 py-12 sm:py-14">
      <div>
        <h1 className="text-4xl font-bold text-[var(--gold-bright)] sm:text-5xl">Mods</h1>
        <p className="mt-2.5 max-w-xl text-xl text-muted">What I&apos;m making for Baldur&apos;s Gate 3, and how far along it is.</p>
      </div>
      {mods.map((mod) => (
        <article key={mod.slug} className="card overflow-hidden">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={mod.image} alt={mod.imageAlt} className="aspect-[16/9] w-full border-b border-border object-cover object-[center_32%] sm:aspect-[5/2]" />
          <div className="space-y-6 p-5 sm:p-7">
            <div className="flex flex-wrap items-center justify-between gap-x-10 gap-y-4">
              <div className="max-w-xl">
                <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
                  <h2 className="text-2xl font-bold text-[var(--gold-bright)] sm:text-3xl">{mod.title}</h2>
                  <span className="tag">{mod.status}</span>
                </div>
                <p className="mt-2">{mod.description}</p>
              </div>
              <Link href={modPath(mod)} className="btn btn-primary">See the progress</Link>
            </div>
            <ul className="grid grid-cols-2 gap-x-7 gap-y-4 md:grid-cols-4">
              {getMeters(mod).map((m) => (
                <li key={m.name}>
                  <p className="mb-1.5 flex justify-between gap-2">
                    <span>{m.name}</span>
                    <span className="font-bold tabular-nums lining-nums text-[var(--gold-bright)]">{m.done} / {m.total}</span>
                  </p>
                  <div aria-hidden className="h-2 border border-border">
                    <div className="h-full bg-[var(--gold)]" style={{ width: `${(m.done / m.total) * 100}%` }} />
                  </div>
                </li>
              ))}
            </ul>
          </div>
        </article>
      ))}
    </div>
  );
}
