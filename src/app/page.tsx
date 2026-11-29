import Link from "next/link";
import { site } from "@/content/site";
import { getPublishedPosts } from "@/lib/posts";
import { PostCard } from "@/components/PostCard";
import { KofiButton } from "@/components/KofiButton";
import { SubscribeForm } from "@/components/SubscribeForm";

export default async function Home() {
  const posts = await getPublishedPosts(3);
  return (
    <div className="space-y-16">
      <section>
        <h1 className="text-4xl font-bold tracking-tight">{site.name}</h1>
        <p className="mt-3 text-xl text-muted">{site.tagline}</p>
        <p className="mt-6 leading-relaxed">{site.bio}</p>
        <KofiButton className="mt-6" />
      </section>

      <section>
        <h2 className="text-2xl font-bold">Projets</h2>
        <div className="mt-6 grid gap-4 sm:grid-cols-2">
          {site.projects.map((p) => {
            const inner = (
              <>
                <span className="text-xs font-medium uppercase tracking-wide text-accent">{p.status}</span>
                <h3 className="mt-1 text-lg font-semibold">{p.title}</h3>
                <p className="mt-1 text-sm text-muted">{p.description}</p>
              </>
            );
            return p.href ? (
              <Link key={p.title} href={p.href} className="rounded-xl border border-border p-5 hover:border-accent">
                {inner}
              </Link>
            ) : (
              <div key={p.title} className="rounded-xl border border-border p-5">{inner}</div>
            );
          })}
        </div>
      </section>

      <section>
        <div className="flex items-baseline justify-between">
          <h2 className="text-2xl font-bold">Derniers posts</h2>
          <Link href="/devlog" className="text-sm text-muted hover:text-foreground">Tout voir →</Link>
        </div>
        <div className="mt-6 space-y-8">
          {posts.length ? (
            posts.map((p) => <PostCard key={p.id} post={p} />)
          ) : (
            <p className="text-muted">Le premier post arrive bientôt.</p>
          )}
        </div>
      </section>

      <SubscribeForm />
    </div>
  );
}
