"use client";

import { useActionState } from "react";
import { subscribe, type SubscribeState } from "@/app/subscribe/actions";

export function SubscribeForm() {
  const [state, action, pending] = useActionState<SubscribeState, FormData>(subscribe, {});
  return (
    <form action={action}>
      <fieldset className="box">
        <legend>Get the big posts by email</legend>
        <p className="text-sm">Only the milestones. Unsubscribe in one click.</p>
        {state.ok ? (
          <p className="mt-3">{state.message}</p>
        ) : (
          <div className="mt-3 flex flex-col gap-2 sm:flex-row">
            <input
              type="email"
              name="email"
              required
              placeholder="you@example.com"
              aria-label="Email address"
              className="field flex-1"
            />
            <input type="text" name="site" tabIndex={-1} autoComplete="off" className="hidden" aria-hidden />
            <button disabled={pending} className="btn">
              {pending ? "Subscribing…" : "Subscribe"}
            </button>
          </div>
        )}
        {!state.ok && state.message && <p className="mt-2 text-sm text-red-700">{state.message}</p>}
      </fieldset>
    </form>
  );
}
