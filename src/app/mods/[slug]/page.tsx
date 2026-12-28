import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { mods } from "@/content/mods";
import { countPieces, getMeters, getMod, percent } from "@/lib/mods";
import { formatDate, getPublishedPosts, postPath } from "@/lib/posts";
import { ModPieces } from "@/components/ModPieces";
import { SubscribeForm } from "@/components/SubscribeForm";

export function generateStaticParams() {
  return mods.map((m) => ({ slug: m.slug }));
}

export async function generateMetadata({ params }: PageProps<"/mods/[slug]">): Promise<Metadata> {
  const mod = getMod((await params).slug);
  if (!mod) return {};
  return {
    title: mod.title,
    description: mod.description,
    openGraph: { title: mod.title, description: mod.description, images: [mod.image] },
  };
}

const h2 = "text-2xl font-bold text-[var(--gold-bright)] sm:text-3xl";

export default function ModPage({ params }: PageProps<"/mods/[slug]">) {
  return (
    <Suspense fallback={<p className="mx-auto max-w-5xl px-4 py-8 text-muted">Loading…</p>}>
      <ModContent params={params} />
    </Suspense>
  );
}

async function ModContent({ params }: { params: Promise<{ slug: string }> }) {
  const mod = getMod((await params).slug);
  if (!mod) notFound();
  const posts = await getPublishedPosts(2, "devlog");

  return (
    <>
      <section className="relative overflow-hidden bg-background">
        <div className="relative h-60 sm:absolute sm:inset-y-0 sm:right-0 sm:h-auto sm:w-[75%] sm:max-w-[1100px]">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={mod.image} alt={mod.imageAlt} className="h-full w-full object-cover object-[center_25%] brightness-[.82]" />
          <div className="absolute -inset-px bg-gradient-to-t from-[var(--background)] to-transparent to-40%" />
          <div className="absolute -inset-px hidden bg-gradient-to-r from-[var(--background)] from-3% via-[var(--background)]/75 via-20% to-transparent to-50% sm:block" />
        </div>
        <div className="relative mx-auto flex max-w-5xl flex-col items-start justify-center gap-3.5 px-4 pb-8 pt-2 sm:min-h-[440px] sm:py-12">
          <Link href="/mods" className="py-2 font-bold text-[var(--gold-bright)] underline underline-offset-4">All mods</Link>
          <h1 className="max-w-md text-4xl font-bold leading-[1.08] text-[var(--gold-bright)] sm:text-6xl">{mod.title}</h1>
          <p className="max-w-md text-xl leading-snug">{mod.description}</p>
          <p className="max-w-md text-[#c9bda9]">
            {mod.status}. {mod.release}. Updated {formatDate(`${mod.updated}T12:00:00Z`)}.
          </p>
          <a href="#subscribe" className="btn btn-primary mt-2">Email me when it&apos;s out</a>
        </div>
      </section>

      <div className="mx-auto max-w-5xl space-y-16 px-4 py-10">
        <section className="space-y-7">
          <div>
            <h2 className={h2}>Where it stands</h2>
            <p className="mt-1.5 max-w-xl text-muted">
              The mod is made of {countPieces(mod)} pieces: scenes, quests and extras. Each mark below is one of them.
            </p>
          </div>
          <ul className="border-t border-border">
            {getMeters(mod).map((m) => (
              <li key={m.name} className="grid grid-cols-[1fr_auto] items-center gap-x-7 gap-y-3 border-b border-border py-4 md:grid-cols-[250px_1fr_5.5rem]">
                <div>
                  <h3 className="font-sans text-xl font-bold tracking-normal">{m.name}</h3>
                  <p className="text-muted">{m.note}</p>
                </div>
                <div aria-hidden className="order-last col-span-2 flex h-5 gap-1 md:order-none md:col-span-1">
                  {Array.from({ length: m.total }, (_, i) => (
                    <span key={i} className={`flex-1 border ${i < m.done ? "border-[var(--gold)] bg-[var(--gold)]" : "border-[#5a4b36]"}`} />
                  ))}
                </div>
                <p className="font-display whitespace-nowrap text-xl font-bold text-[var(--gold-bright)]">{percent(m)}%</p>
              </li>
            ))}
          </ul>
        </section>

        <ModPieces groups={mod.groups} />

        <div className="grid gap-12 md:grid-cols-[1fr_1.4fr]">
          <section>
            <h2 className={h2}>Up next</h2>
            <ol className="mt-4 list-decimal space-y-3.5 pl-6">
              {mod.next.map((n) => (
                <li key={n.title} className="pl-1.5"><strong>{n.title}</strong> {n.text}</li>
              ))}
            </ol>
          </section>
          {posts.length > 0 && (
            <section>
              <h2 className={h2}>From the devlog</h2>
              <div className="mt-4 grid gap-6 sm:grid-cols-2">
                {posts.map((p) => (
                  <Link key={p.id} href={postPath(p)} className="group block">
                    {p.cover_url && (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={p.cover_url} alt="" className="mb-3 aspect-[16/9] w-full rounded-[var(--radius)] object-cover" />
                    )}
                    <span className="block text-xl font-bold leading-snug text-[var(--gold-bright)] group-hover:underline">{p.title}</span>
                    <span className="mt-0.5 block text-muted">{formatDate(p.published_at)}</span>
                  </Link>
                ))}
              </div>
            </section>
          )}
        </div>

        <div className="mx-auto max-w-xl"><SubscribeForm /></div>
      </div>
    </>
  );
}
