import { getApprovedComments } from "@/lib/comments";
import { formatDate } from "@/lib/posts";
import { CommentForm } from "./CommentForm";

export async function Comments({ postId }: Readonly<{ postId: string }>) {
  const comments = await getApprovedComments(postId);
  return (
    <section id="comments" className="card scroll-mt-20 p-6 sm:p-10">
      <h2 className="text-2xl font-black tracking-tight">
        Comments {comments.length > 0 && <span className="text-muted">({comments.length})</span>}
      </h2>

      {comments.length > 0 ? (
        <ul className="mt-6 divide-y divide-border">
          {comments.map((c) => (
            <li key={c.id} className="py-4 first:pt-0">
              <p className="flex flex-wrap items-baseline gap-x-2">
                <span className="font-extrabold">{c.author_name}</span>
                <time className="text-sm text-muted">{formatDate(c.created_at)}</time>
              </p>
              {/* Plain text: React escapes it, line breaks are kept */}
              <p className="mt-1 whitespace-pre-line break-words">{c.body}</p>
            </li>
          ))}
        </ul>
      ) : (
        <p className="mt-2 text-muted">No comments yet. Be the first!</p>
      )}

      <div className="mt-8 border-t border-border pt-6">
        <h3 className="mb-3 text-lg font-extrabold">Leave a comment</h3>
        <CommentForm postId={postId} />
      </div>
    </section>
  );
}
