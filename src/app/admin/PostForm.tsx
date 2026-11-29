"use client";

import { useActionState, useState } from "react";
import { savePost, deletePost, type SaveState } from "./actions";
import type { Post } from "@/lib/types";

const input = "field";

export function PostForm({ post, initialMessage }: { post?: Post; initialMessage?: string }) {
  const [state, action, pending] = useActionState<SaveState, FormData>(savePost, {
    messages: initialMessage ? [initialMessage] : [],
  });
  const [published, setPublished] = useState(post?.published ?? false);

  return (
    <div className="space-y-6">
      <form action={action} className="space-y-4" onSubmit={(e) => {
        const intent = (e.nativeEvent as SubmitEvent).submitter?.getAttribute("value");
        if (intent === "publish") setPublished(true);
        if (intent === "unpublish") setPublished(false);
      }}>
        {post && <input type="hidden" name="id" value={post.id} />}

        <label className="block space-y-1">
          <span className="font-bold">Title</span>
          <input name="title" required defaultValue={post?.title} className={input} />
        </label>
        <label className="block space-y-1">
          <span className="font-bold">Slug (URL) <span className="text-muted">— leave empty to generate from the title</span></span>
          <input name="slug" defaultValue={post?.slug} className={input} />
        </label>
        <label className="block space-y-1">
          <span className="font-bold">Excerpt (summary shown in the list)</span>
          <textarea name="excerpt" rows={2} defaultValue={post?.excerpt} className={input} />
        </label>
        <label className="block space-y-1">
          <span className="font-bold">Cover image (URL)</span>
          <input name="cover_url" type="url" defaultValue={post?.cover_url ?? ""} className={input} />
        </label>
        <label className="block space-y-1">
          <span className="font-bold">Content (Markdown)</span>
          <textarea name="content" rows={20} defaultValue={post?.content} className={`${input} font-mono text-sm`} />
        </label>

        <fieldset className="card space-y-3 p-5">
          <legend className="px-1 font-extrabold">On publish</legend>
          <label className="flex items-center gap-2">
            <input type="checkbox" name="send_email" disabled={!!post?.emailed_at} />
            <span>Email to subscribers {post?.emailed_at && <em className="text-muted">(already sent)</em>}</span>
          </label>
          <label className="flex items-center gap-2">
            <input type="checkbox" name="share_bluesky" defaultChecked={!post?.bluesky_posted_at} disabled={!!post?.bluesky_posted_at} />
            <span>Share on Bluesky {post?.bluesky_posted_at && <em className="text-muted">(already shared)</em>}</span>
          </label>
          {!post?.bluesky_posted_at && (
            <input name="accroche" placeholder="Bluesky post text (optional)" maxLength={250} className={input} />
          )}
        </fieldset>

        <div className="flex flex-wrap gap-3">
          <button name="intent" value="draft" disabled={pending}
            className="btn">
            {published ? "Save" : "Save draft"}
          </button>
          {!published ? (
            <button name="intent" value="publish" disabled={pending}
              className="btn btn-primary">
              Publish
            </button>
          ) : (
            <>
              <button name="intent" value="publish" disabled={pending}
                className="btn btn-primary">
                Save + email/share
              </button>
              <button name="intent" value="unpublish" disabled={pending}
                className="btn">
                Unpublish
              </button>
            </>
          )}
          {post?.published && (
            <a href={`/devlog/${post.slug}`} target="_blank" className="self-center text-sm underline">View post</a>
          )}
        </div>

        {pending && <p className="text-sm text-muted">Working…</p>}
        {state.messages.length > 0 && (
          <ul className="card px-4 py-3 text-sm">
            {state.messages.map((m) => <li key={m}>{m}</li>)}
          </ul>
        )}
      </form>

      {post && (
        <form action={deletePost} onSubmit={(e) => { if (!confirm("Delete this post permanently?")) e.preventDefault(); }}>
          <input type="hidden" name="id" value={post.id} />
          <button className="text-sm font-bold text-red-600 hover:underline">Delete post</button>
        </form>
      )}
    </div>
  );
}
