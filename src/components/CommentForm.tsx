"use client";

import Link from "next/link";
import { useActionState, useEffect, useRef } from "react";
import { addComment, type CommentState } from "@/app/devlog/actions";

export function CommentForm({ postId }: Readonly<{ postId: string }>) {
  const [state, action, pending] = useActionState<CommentState, FormData>(addComment, {});
  // When the form appeared: bots that submit instantly are ignored by the server.
  const startedAt = useRef(0);
  useEffect(() => {
    startedAt.current = Date.now();
  }, []);
  const submit = (formData: FormData) => {
    formData.set("t", String(startedAt.current));
    return action(formData);
  };

  if (state.ok) {
    return <p className="border border-[var(--gold)]/40 bg-[var(--gold)]/10 px-4 py-3 font-semibold">{state.message}</p>;
  }

  return (
    <form action={submit} className="space-y-3">
      <input type="hidden" name="post_id" value={postId} />
      <input type="text" name="website" tabIndex={-1} autoComplete="off" className="hidden" aria-hidden />
      <label className="block">
        <span className="text-sm font-bold">Name</span>
        <input name="name" required maxLength={40} autoComplete="nickname" className="field mt-1" />
      </label>
      <label className="block">
        <span className="text-sm font-bold">Comment</span>
        <textarea name="body" required maxLength={2000} rows={4} className="field mt-1" />
      </label>
      {state.message && <p className="text-sm font-semibold text-red-400">{state.message}</p>}
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
        <button type="submit" disabled={pending} className="btn btn-primary">
          {pending ? "Sending…" : "Post comment"}
        </button>
        <p className="text-xs text-muted">
          Comments are checked before they appear. Your name and message will be public.{" "}
          <Link href="/privacy" className="underline hover:text-foreground">Privacy policy</Link>
        </p>
      </div>
    </form>
  );
}
