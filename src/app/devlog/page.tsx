import type { Metadata } from "next";
import { getPublishedPosts } from "@/lib/posts";
import { PostCard } from "@/components/PostCard";
import { ProfileHeader } from "@/components/ProfileHeader";
import { Sidebar } from "@/components/Sidebar";

export const metadata: Metadata = { title: "Devlog" };

export default async function DevlogPage() {
  const posts = await getPublishedPosts(undefined, "devlog");
  return (
    <>
      <ProfileHeader active="/devlog" />
      <div className="mx-auto grid max-w-5xl gap-6 px-4 py-8 lg:grid-cols-[1fr_320px]">
        <section className="space-y-4">
          <h2 className="text-xl font-extrabold">All posts <span className="text-muted">({posts.length})</span></h2>
          {posts.length ? (
            posts.map((p) => <PostCard key={p.id} post={p} />)
          ) : (
            <div className="card p-6 text-muted">The first post is on its way.</div>
          )}
        </section>
        <Sidebar about={false} />
      </div>
    </>
  );
}
