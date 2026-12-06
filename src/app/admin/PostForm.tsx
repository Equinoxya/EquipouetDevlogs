"use client";

import { useActionState, useRef, useState } from "react";
import { savePost, deletePost, type SaveState } from "./actions";
import type { Post } from "@/lib/types";
import { LEVELS, MOODS, postPath } from "@/lib/paths";
import { ImageUpload } from "./ImageUpload";
import { formatParis, isoToParisLocal } from "@/lib/paris-time";

const input = "field";

export function PostForm({ post, initialMessage }: { post?: Post; initialMessage?: string }) {
  const [state, action, pending] = useActionState<SaveState, FormData>(savePost, {
    messages: initialMessage ? [initialMessage] : [],
  });
  const [published, setPublished] = useState(post?.published ?? false);
  const scheduled = !published && !!post?.scheduled_at;
  const [cover, setCover] = useState(post?.cover_url ?? "");
  const contentRef = useRef<HTMLTextAreaElement>(null);

  // Inserts a Markdown image at the cursor position in the content.
  function insertImage(url: string) {
    const el = contentRef.current;
    if (!el) return;
    el.setRangeText(`\n![](${url})\n`, el.selectionStart, el.selectionEnd, "end");
    el.focus();
  }

  return (
    <div className="space-y-6">
      <form action={action} className="space-y-4" onSubmit={(e) => {
        const intent = (e.nativeEvent as SubmitEvent).submitter?.getAttribute("value");
        if (intent === "publish") setPublished(true);
        if (intent === "unpublish") setPublished(false);
      }}>
        {post && <input type="hidden" name="id" value={post.id} />}

        <label className="block space-y-1">
          <span className="font-bold">Type</span>
          <select name="kind" defaultValue={post?.kind ?? "devlog"} className={input}>
            <option value="devlog">Devlog</option>
            <option value="guide">Guide (how to…)</option>
          </select>
        </label>
        <label className="block space-y-1">
          <span className="font-bold">Mood <span className="text-muted">— devlogs only</span></span>
          <select name="mood" defaultValue={post?.mood ?? ""} className={input}>
            <option value="">—</option>
            {Object.entries(MOODS).map(([v, m]) => <option key={v} value={v}>{m.label}</option>)}
          </select>
        </label>
        <label className="block space-y-1">
          <span className="font-bold">Level <span className="text-muted">— guides only</span></span>
          <select name="level" defaultValue={post?.level ?? ""} className={input}>
            <option value="">—</option>
            {Object.entries(LEVELS).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
          </select>
        </label>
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
          <input name="cover_url" type="url" value={cover} onChange={(e) => setCover(e.target.value)} className={input} />
        </label>
        <div className="flex flex-wrap items-center gap-3">
          <ImageUpload label="Upload cover" onUploaded={setCover} />
          {/* eslint-disable-next-line @next/next/no-img-element */}
          {cover && <img src={cover} alt="" className="h-20 object-cover" />}
        </div>
        <label className="block space-y-1">
          <span className="font-bold">Content (Markdown)</span>
          <textarea ref={contentRef} name="content" rows={20} defaultValue={post?.content} className={`${input} font-mono text-sm`} />
        </label>
        <ImageUpload label="Insert image in content" onUploaded={insertImage} />

        <fieldset className="card space-y-3 p-5">
          <legend className="px-1 font-extrabold">On publish {!published && <span className="font-normal text-muted">(now or scheduled)</span>}</legend>
          <label className="flex items-center gap-2">
            <input type="checkbox" name="send_email" defaultChecked={scheduled && post?.schedule_email} disabled={!!post?.emailed_at} />
            <span>Email to subscribers {post?.emailed_at && <em className="text-muted">(already sent)</em>}</span>
          </label>
          <label className="flex items-center gap-2">
            <input type="checkbox" name="share_bluesky" defaultChecked={scheduled ? post?.schedule_bluesky : !post?.bluesky_posted_at} disabled={!!post?.bluesky_posted_at} />
            <span>Share on Bluesky {post?.bluesky_posted_at && <em className="text-muted">(already shared)</em>}</span>
          </label>
          {!post?.bluesky_posted_at && (
            <input name="accroche" defaultValue={post?.schedule_accroche ?? ""} placeholder="Bluesky post text (optional)" maxLength={250} className={input} />
          )}
        </fieldset>

        {!published && (
          <fieldset className="card space-y-3 p-5">
            <legend className="px-1 font-extrabold">Schedule</legend>
            {scheduled && (
              <p className="text-sm">⏰ Will be published on <strong>{formatParis(post!.scheduled_at)}</strong></p>
            )}
            <label className="block space-y-1">
              <span className="font-bold">Publish on <span className="text-muted">(Paris time, within 15 min)</span></span>
              <input type="datetime-local" name="scheduled_at" defaultValue={isoToParisLocal(post?.scheduled_at ?? null)} className={input} />
            </label>
            <div className="flex flex-wrap gap-3">
              <button type="submit" name="intent" value="schedule" disabled={pending} className="btn">
                {scheduled ? "Update schedule" : "Schedule"}
              </button>
              {scheduled && (
                <button type="submit" name="intent" value="unschedule" disabled={pending} className="btn">
                  Cancel schedule
                </button>
              )}
            </div>
          </fieldset>
        )}

        <div className="flex flex-wrap gap-3">
          <button name="intent" value="draft" disabled={pending}
            className="btn">
            {published || scheduled ? "Save" : "Save draft"}
          </button>
          {!published ? (
            <button name="intent" value="publish" disabled={pending}
              className="btn btn-primary">
              Publish now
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
            <a href={postPath(post)} target="_blank" className="self-center text-sm underline">View post</a>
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
