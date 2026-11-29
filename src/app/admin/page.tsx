import Link from "next/link";
import { Suspense } from "react";
import { requireAdmin } from "@/lib/auth";
import { formatDate } from "@/lib/posts";
import type { Post } from "@/lib/types";

export default function AdminPage() {
  return (
    <Suspense fallback={<p className="text-muted">Chargement…</p>}>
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
        <span className="text-sm text-muted">{count ?? 0} abonné(s) confirmé(s)</span>
      </div>
      <ul className="divide-y divide-border rounded-xl border border-border">
        {(posts as Post[] | null)?.map((p) => (
          <li key={p.id}>
            <Link href={`/admin/${p.id}`} className="flex items-center gap-4 px-4 py-3 hover:bg-border/40">
              <span className="flex-1 font-medium">{p.title}</span>
              {p.emailed_at && <span title="Envoyé par mail">✉️</span>}
              {p.bluesky_posted_at && <span title="Partagé sur Bluesky">🦋</span>}
              <span className={`text-xs ${p.published ? "text-green-600" : "text-muted"}`}>
                {p.published ? `Publié le ${formatDate(p.published_at)}` : "Brouillon"}
              </span>
            </Link>
          </li>
        ))}
        {!posts?.length && <li className="px-4 py-6 text-muted">Aucun post. <Link href="/admin/new" className="underline">Écrire le premier</Link></li>}
      </ul>
    </div>
  );
}
