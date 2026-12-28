import Link from "next/link";
import { getPublishedPosts } from "@/lib/posts";
import { mods } from "@/content/mods";
import { ModBanner } from "@/components/ModBanner";
import { PostCard } from "@/components/PostCard";
import { ProfileHeader } from "@/components/ProfileHeader";
import { Sidebar } from "@/components/Sidebar";

export default async function Home() {
  const [featured, ...others] = await getPublishedPosts(5);
  return (
    <>
      <ProfileHeader active="/" />
      <div className="mx-auto grid max-w-5xl gap-6 px-4 py-10 lg:grid-cols-[300px_1fr]">
        <div className="order-2 lg:order-1"><Sidebar /></div>
        <section className="order-1 space-y-5 lg:order-2">
          {mods[0] && <ModBanner mod={mods[0]} />}
          <h2 className="section-title">Latest</h2>
          {featured ? (
            <>
              <PostCard post={featured} variant="featured" />
              {others.length > 0 && (
                <div className="grid gap-5 sm:grid-cols-2">
                  {others.map((p) => <PostCard key={p.id} post={p} variant="compact" />)}
                </div>
              )}
              <div className="flex gap-3">
                <Link href="/devlog" className="btn flex-1">All devlogs</Link>
                <Link href="/guides" className="btn flex-1">All guides</Link>
              </div>
            </>
          ) : (
            <div className="card p-6 text-muted">The first post is on its way.</div>
          )}
        </section>
      </div>
    </>
  );
}
