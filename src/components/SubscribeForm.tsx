"use client";

import { useActionState } from "react";
import { subscribe, type SubscribeState } from "@/app/subscribe/actions";

export function SubscribeForm() {
  const [state, action, pending] = useActionState<SubscribeState, FormData>(subscribe, {});
  return (
    <form action={action} className="rounded-xl border border-border p-5">
      <p className="font-semibold">Get the big posts by email</p>
      <p className="mt-1 text-sm text-muted">No spam, one-click unsubscribe.</p>
      {state.ok ? (
        <p className="mt-4 text-sm">{state.message}</p>
      ) : (
        <div className="mt-4 flex flex-col gap-2 sm:flex-row">
          <input
            type="email"
            name="email"
            required
            placeholder="you@example.com"
            aria-label="Email address"
            className="flex-1 rounded-lg border border-border bg-transparent px-3 py-2"
          />
          <input type="text" name="site" tabIndex={-1} autoComplete="off" className="hidden" aria-hidden />
          <button
            disabled={pending}
            className="rounded-lg bg-foreground px-4 py-2 font-medium text-background disabled:opacity-50"
          >
            {pending ? "…" : "Subscribe"}
          </button>
        </div>
      )}
      {!state.ok && state.message && <p className="mt-2 text-sm text-red-600">{state.message}</p>}
    </form>
  );
}
