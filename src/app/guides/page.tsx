import type { Metadata } from "next";
import { getPublishedPosts } from "@/lib/posts";
import { PostCard } from "@/components/PostCard";
import { ProfileHeader } from "@/components/ProfileHeader";
import { Sidebar } from "@/components/Sidebar";

export const metadata: Metadata = { title: "Guides" };

export default async function GuidesPage() {
  const posts = await getPublishedPosts(undefined, "guide");
  return (
    <>
      <ProfileHeader active="/guides" />
      <div className="mx-auto grid max-w-5xl gap-6 px-4 py-8 lg:grid-cols-[1fr_320px]">
        <section className="space-y-4">
          <div>
            <h2 className="text-xl font-extrabold">Guides <span className="text-muted">({posts.length})</span></h2>
            <p className="mt-1 text-muted">Step-by-step how-tos for modding Baldur&apos;s Gate 3.</p>
          </div>
          {posts.length ? (
            posts.map((p) => <PostCard key={p.id} post={p} />)
          ) : (
            <div className="card p-6 text-muted">The first guide is on its way.</div>
          )}
        </section>
        <Sidebar about={false} />
      </div>
    </>
  );
}
