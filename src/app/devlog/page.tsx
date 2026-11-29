import type { Metadata } from "next";
import { getPublishedPosts } from "@/lib/posts";
import { PostCard } from "@/components/PostCard";
import { SubscribeForm } from "@/components/SubscribeForm";

export const metadata: Metadata = { title: "Devlog" };

export default async function DevlogPage() {
  const posts = await getPublishedPosts();
  return (
    <div className="space-y-10">
      <div>
        <h1 className="text-[2.6rem] font-bold leading-none">Devlog</h1>
        <p className="mt-3 italic">Everything I write about making my games, newest first.</p>
      </div>
      {posts.length ? (
        <ul className="space-y-3">
          {posts.map((p) => <PostCard key={p.id} post={p} />)}
        </ul>
      ) : (
        <p>Nothing yet. The first post is on its way.</p>
      )}
      <SubscribeForm />
    </div>
  );
}
