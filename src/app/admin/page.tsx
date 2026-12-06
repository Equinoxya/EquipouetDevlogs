import Link from "next/link";
import { Suspense } from "react";
import { requireAdmin } from "@/lib/auth";
import { formatDate } from "@/lib/posts";
import { formatParis } from "@/lib/paris-time";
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
        <h1 className="text-2xl font-black">Posts</h1>
        <span className="text-sm text-muted">{count ?? 0} confirmed subscriber(s)</span>
      </div>
      <ul className="card divide-y divide-border">
        {(posts as Post[] | null)?.map((p) => (
          <li key={p.id} className="flex flex-wrap items-center gap-2 px-5 py-3">
            <Link href={`/admin/${p.id}`} className="flex-1 font-extrabold hover:underline">{p.title}</Link>{" "}
            {p.kind === "guide" && <span className="rounded-full bg-accent/25 px-2 py-0.5 text-xs font-bold">Guide</span>}
            {p.emailed_at && <span title="Emailed">✉️</span>}
            {p.bluesky_posted_at && <span title="Shared on Bluesky">🦋</span>}{" "}
            <i className="text-sm text-muted">
              ({postStatus(p)})
            </i>
          </li>
        ))}
        {!posts?.length && <li className="px-5 py-6 text-muted">No posts yet. <Link href="/admin/new">Write the first one</Link></li>}
      </ul>
    </div>
  );
}

function postStatus(p: Post) {
  if (p.published) return `published ${formatDate(p.published_at)}`;
  if (p.scheduled_at) return `⏰ scheduled ${formatParis(p.scheduled_at)}`;
  return "draft";
}
