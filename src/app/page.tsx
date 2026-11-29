import Link from "next/link";
import { site } from "@/content/site";
import { getPublishedPosts } from "@/lib/posts";
import { PostCard } from "@/components/PostCard";
import { KofiButton } from "@/components/KofiButton";
import { SubscribeForm } from "@/components/SubscribeForm";

export default async function Home() {
  const posts = await getPublishedPosts(5);
  return (
    <div className="space-y-12">
      <section>
        <h1 className="text-[2.6rem] font-bold leading-none">{site.name}</h1>
        <p className="mt-3 text-xl italic">{site.tagline}</p>
        <p className="mt-5">{site.bio}</p>
        <KofiButton className="mt-5" />
      </section>

      <section>
        <h2 className="text-2xl font-bold">What I&apos;m making</h2>
        <ul className="mt-3 list-disc space-y-3 pl-6">
          {site.projects.map((p) => (
            <li key={p.title}>
              {p.href ? <Link href={p.href} className="font-bold">{p.title}</Link> : <b>{p.title}</b>}{" "}
              <i className="text-muted">({p.status.toLowerCase()})</i>
              <br />
              {p.description}
            </li>
          ))}
        </ul>
      </section>

      <section>
        <h2 className="text-2xl font-bold">Devlog</h2>
        {posts.length ? (
          <ul className="mt-3 space-y-3">
            {posts.map((p) => <PostCard key={p.id} post={p} />)}
          </ul>
        ) : (
          <p className="mt-3">Nothing yet. The first post is on its way.</p>
        )}
        <p className="mt-4"><Link href="/devlog">All posts</Link></p>
      </section>

      <SubscribeForm />
    </div>
  );
}
