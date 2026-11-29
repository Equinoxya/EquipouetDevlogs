"use client";

import Link from "next/link";
import { useActionState } from "react";
import { subscribe, type SubscribeState } from "@/app/subscribe/actions";

export function SubscribeForm() {
  const [state, action, pending] = useActionState<SubscribeState, FormData>(subscribe, {});
  return (
    <form id="subscribe" action={action} className="card scroll-mt-20 p-5">
      <h2 className="text-lg font-extrabold">Get the big posts by email</h2>
      <p className="mt-1 text-sm text-muted">Only the milestones. Unsubscribe in one click.</p>
      {state.ok ? (
        <p className="mt-4 rounded-xl bg-accent/25 px-4 py-3 text-sm font-semibold">{state.message}</p>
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
      {!state.ok && state.message && <p className="mt-2 text-sm font-semibold text-red-600">{state.message}</p>}
      <p className="mt-3 text-xs text-muted">
        Your email is only used to send devlog posts.{" "}
        <Link href="/privacy" className="underline hover:text-foreground">Privacy policy</Link>
      </p>
    </form>
  );
}
