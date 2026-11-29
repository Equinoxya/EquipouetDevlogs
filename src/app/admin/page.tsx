import Link from "next/link";
import { Suspense } from "react";
import { requireAdmin } from "@/lib/auth";
import { formatDate } from "@/lib/posts";
import type { Post } from "@/lib/types";

export default function AdminPage() {
  return (
    <Suspense fallback={<p>Loading…</p>}>
      <PostList />
    </Suspense>
  );
}

async function PostList() {
  const { supabase } = await requireAdmin();
  const [{ data: posts }, { count }] = await Promise.all([
    supabase.from("posts").select("*").order("created_at", { ascending: false }),
    supabase.from("abonnes").select("*", { count: "exact", head: true }).eq("confirme", true),
  ]);

  return (
    <div className="space-y-6">
      <div className="flex items-baseline justify-between">
        <h1 className="text-2xl font-bold">Posts</h1>
        <span className="text-sm text-muted">{count ?? 0} confirmed subscriber(s)</span>
      </div>
      <ul className="list-disc space-y-1 pl-6">
        {(posts as Post[] | null)?.map((p) => (
          <li key={p.id}>
            <Link href={`/admin/${p.id}`} className="font-bold">{p.title}</Link>{" "}
            {p.emailed_at && <span title="Emailed">✉️</span>}
            {p.bluesky_posted_at && <span title="Shared on Bluesky">🦋</span>}{" "}
            <i className="text-sm text-muted">
              ({p.published ? `published ${formatDate(p.published_at)}` : "draft"})
            </i>
          </li>
        ))}
        {!posts?.length && <li>No posts yet. <Link href="/admin/new">Write the first one</Link></li>}
      </ul>
    </div>
  );
}
