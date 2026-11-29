"use client";

import { useActionState } from "react";
import { login } from "./actions";

export default function LoginPage() {
  const [error, action, pending] = useActionState(login, null);
  return (
    <form action={action} className="card mx-auto mt-12 max-w-sm space-y-4 p-8">
      <h1 className="text-2xl font-black">Admin sign in</h1>
      <input name="email" type="email" required placeholder="Email" autoComplete="email"
        className="field" />
      <input name="password" type="password" required placeholder="Password" autoComplete="current-password"
        className="field" />
      {error && <p className="text-sm font-medium text-red-600">{error}</p>}
      <button disabled={pending}
        className="btn btn-dark w-full">
        {pending ? "Signing in…" : "Sign in"}
      </button>
    </form>
  );
}
