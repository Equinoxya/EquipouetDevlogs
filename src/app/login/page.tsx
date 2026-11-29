"use client";

import { useActionState } from "react";
import { login } from "./actions";

export default function LoginPage() {
  const [error, action, pending] = useActionState(login, null);
  return (
    <form action={action} className="mx-auto max-w-sm space-y-4">
      <h1 className="text-2xl font-bold">Admin sign in</h1>
      <input name="email" type="email" required placeholder="Email" autoComplete="email"
        className="field" />
      <input name="password" type="password" required placeholder="Password" autoComplete="current-password"
        className="field" />
      {error && <p className="text-sm font-medium text-red-700">{error}</p>}
      <button disabled={pending}
        className="btn">
        {pending ? "Signing in…" : "Sign in"}
      </button>
    </form>
  );
}
