import { Suspense } from "react";
import { notFound } from "next/navigation";
import { requireAdmin } from "@/lib/auth";
import { PostForm } from "../PostForm";
import type { Post } from "@/lib/types";

export default function EditPostPage({ params, searchParams }: PageProps<"/admin/[id]">) {
  return (
    <Suspense fallback={<p className="text-muted">Chargement…</p>}>
      <Editor params={params} searchParams={searchParams} />
    </Suspense>
  );
}

async function Editor({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const [{ id }, { msg }] = await Promise.all([params, searchParams]);
  const { supabase } = await requireAdmin();
  const { data: post } = await supabase.from("posts").select("*").eq("id", id).maybeSingle();
  if (!post) notFound();
  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">Modifier le post</h1>
      <PostForm key={post.updated_at} post={post as Post} initialMessage={typeof msg === "string" ? msg : undefined} />
    </div>
  );
}
