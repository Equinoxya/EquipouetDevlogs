import type { Metadata } from "next";
import { getPublishedPosts } from "@/lib/posts";
import { PostCard } from "@/components/PostCard";
import { SubscribeForm } from "@/components/SubscribeForm";

export const metadata: Metadata = { title: "Devlog" };

export default async function DevlogPage() {
  const posts = await getPublishedPosts();
  return (
    <div className="space-y-12">
      <h1 className="text-4xl font-bold tracking-tight">Devlog</h1>
      <div className="space-y-10">
        {posts.length ? (
          posts.map((p) => <PostCard key={p.id} post={p} />)
        ) : (
          <p className="text-muted">Aucun post pour l&apos;instant.</p>
        )}
      </div>
      <SubscribeForm />
    </div>
  );
}
