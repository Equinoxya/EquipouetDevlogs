"use client";

import Link from "next/link";
import { useActionState } from "react";
import { subscribe, type SubscribeState } from "@/app/subscribe/actions";

export function SubscribeForm() {
  const [state, action, pending] = useActionState<SubscribeState, FormData>(subscribe, {});
  return (
    <form id="subscribe" action={action} className="card scroll-mt-20 p-5">
      <h2 className="section-title">Raven post</h2>
      <p className="mt-3 font-bold">Get the big posts by email</p>
      <p className="mt-0.5 text-sm text-muted">Only the milestones. Unsubscribe in one click.</p>
      {state.ok ? (
        <p className="mt-4 border border-[var(--gold)]/40 bg-[var(--gold)]/10 px-4 py-3 text-sm font-semibold">{state.message}</p>
      ) : (
        <div className="mt-4 space-y-2">
          <input
            type="email"
            name="email"
            required
            placeholder="you@example.com"
            aria-label="Email address"
            className="field"
          />
          <input type="text" name="site" tabIndex={-1} autoComplete="off" className="hidden" aria-hidden />
          <button disabled={pending} className="btn btn-dark w-full">
            {pending ? "Subscribing…" : "Subscribe"}
          </button>
        </div>
      )}
      {!state.ok && state.message && <p className="mt-2 text-sm font-semibold text-red-400">{state.message}</p>}
      <p className="mt-3 text-xs text-muted">
        Your email is only used to send devlog posts.{" "}
        <Link href="/privacy" className="underline hover:text-foreground">Privacy policy</Link>
      </p>
    </form>
  );
}
