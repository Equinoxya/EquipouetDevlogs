import { getApprovedComments } from "@/lib/comments";
import { formatDate } from "@/lib/posts";
import { site } from "@/content/site";
import { CommentForm } from "./CommentForm";

export async function Comments({ postId }: Readonly<{ postId: string }>) {
  const comments = await getApprovedComments(postId);
  return (
    <section id="comments" className="card scroll-mt-20 p-6 sm:p-10">
      <h2 className="section-title">
        Comments {comments.length > 0 && <span className="text-muted">({comments.length})</span>}
      </h2>

      {comments.length > 0 ? (
        <ul className="mt-6 divide-y divide-border">
          {comments.map((c) => (
            <li key={c.id} className="py-4 first:pt-0">
              <p className="flex flex-wrap items-baseline gap-x-2">
                <span className="font-bold text-[var(--gold-bright)]">{c.author_name}</span>
                <time className="text-sm text-muted">{formatDate(c.created_at)}</time>
              </p>
              {/* Plain text: React escapes it, line breaks are kept */}
              <p className="mt-1 whitespace-pre-line break-words">{c.body}</p>
              {c.reply && (
                <div className="mt-3 ml-4 border-l-2 border-[var(--gold)] pl-4">
                  <p className="flex flex-wrap items-baseline gap-x-2">
                    <span className="font-bold text-[var(--gold-bright)]">{site.name}</span>
                    <span className="text-xs font-bold uppercase text-muted">Author</span>
                    {c.replied_at && <time className="text-sm text-muted">{formatDate(c.replied_at)}</time>}
                  </p>
                  <p className="mt-1 whitespace-pre-line break-words">{c.reply}</p>
                </div>
              )}
            </li>
          ))}
        </ul>
      ) : (
        <p className="mt-2 text-muted">No comments yet. Be the first!</p>
      )}

      <div className="mt-8 border-t border-border pt-6">
        <h3 className="mb-3 text-lg font-bold">Leave a comment</h3>
        <CommentForm postId={postId} />
      </div>
    </section>
  );
}
