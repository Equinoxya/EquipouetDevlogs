import Link from "next/link";
import { Suspense } from "react";
import { requireAdmin } from "@/lib/auth";
import { formatDate, postPath } from "@/lib/posts";
import type { PostKind } from "@/lib/types";
import type { Comment } from "@/lib/comments";
import { approveComment, deleteComment, replyComment } from "../actions";

type Row = Comment & { posts: { title: string; slug: string; kind: PostKind } | null };

export default function AdminCommentsPage() {
  return (
    <Suspense fallback={<p>Loading…</p>}>
      <CommentList />
    </Suspense>
  );
}

async function CommentList() {
  const { supabase } = await requireAdmin();
  const { data } = await supabase
    .from("comments")
    .select("id, post_id, author_name, body, approved, created_at, reply, replied_at, posts(title, slug, kind)")
    .order("created_at", { ascending: false })
    .limit(200);
  const rows = (data ?? []) as unknown as Row[];
  const pending = rows.filter((c) => !c.approved);
  const approved = rows.filter((c) => c.approved);

  return (
    <div className="space-y-10">
      <section className="space-y-4">
        <h1 className="text-2xl font-black">
          Waiting for approval <span className="text-muted">({pending.length})</span>
        </h1>
        {pending.length ? (
          pending.map((c) => <CommentRow key={c.id} c={c} />)
        ) : (
          <p className="card px-5 py-6 text-muted">Nothing to review.</p>
        )}
      </section>

      <section className="space-y-4">
        <h2 className="text-xl font-black">
          Published <span className="text-muted">({approved.length})</span>
        </h2>
        {approved.length ? (
          approved.map((c) => <CommentRow key={c.id} c={c} />)
        ) : (
          <p className="card px-5 py-6 text-muted">No published comments yet.</p>
        )}
      </section>
    </div>
  );
}

function CommentRow({ c }: Readonly<{ c: Row }>) {
  return (
    <article className="card p-5">
      <p className="flex flex-wrap items-baseline gap-x-2 text-sm">
        <span className="text-base font-extrabold">{c.author_name}</span>
        <span className="text-muted">{formatDate(c.created_at)}</span>
        {c.posts && (
          <span className="text-muted">
            on <Link href={postPath(c.posts)} className="font-bold hover:underline">{c.posts.title}</Link>
          </span>
        )}
      </p>
      <p className="mt-2 whitespace-pre-line break-words">{c.body}</p>
      <div className="mt-4 flex gap-3">
        {!c.approved && (
          <form action={approveComment}>
            <input type="hidden" name="id" value={c.id} />
            <button type="submit" className="btn btn-primary !px-4 !py-1.5 text-sm">Approve</button>
          </form>
        )}
        <form action={deleteComment}>
          <input type="hidden" name="id" value={c.id} />
          <button type="submit" className="btn !px-4 !py-1.5 text-sm text-red-600">Delete</button>
        </form>
      </div>
      <form action={replyComment} className="mt-4 space-y-2 border-t border-border pt-4">
        <input type="hidden" name="id" value={c.id} />
        <label className="block">
          <span className="text-sm font-bold">Your reply{c.replied_at && <span className="font-normal text-muted"> · {formatDate(c.replied_at)}</span>}</span>
          <textarea name="reply" defaultValue={c.reply ?? ""} maxLength={2000} rows={2} className="field mt-1" />
        </label>
        <button type="submit" className="btn !px-4 !py-1.5 text-sm">
          {c.reply ? "Update reply" : c.approved ? "Reply" : "Approve & reply"}
        </button>
        <p className="text-xs text-muted">Leave empty and save to remove the reply.</p>
      </form>
    </article>
  );
}
