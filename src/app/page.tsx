import Link from "next/link";
import { getPublishedPosts } from "@/lib/posts";
import { PostCard } from "@/components/PostCard";
import { ProfileHeader } from "@/components/ProfileHeader";
import { Sidebar } from "@/components/Sidebar";

export default async function Home() {
  const posts = await getPublishedPosts(4);
  return (
    <>
      <ProfileHeader active="/" />
      <div className="mx-auto grid max-w-5xl gap-6 px-4 py-8 lg:grid-cols-[320px_1fr]">
        <div className="order-2 lg:order-1"><Sidebar /></div>
        <section className="order-1 space-y-4 lg:order-2">
          <h2 className="text-xl font-extrabold">Latest posts</h2>
          {posts.length ? (
            posts.map((p) => <PostCard key={p.id} post={p} />)
          ) : (
            <div className="card p-6 text-muted">The first post is on its way.</div>
          )}
          {posts.length > 0 && (
            <Link href="/devlog" className="btn w-full">See all posts</Link>
          )}
        </section>
      </div>
    </>
  );
}
