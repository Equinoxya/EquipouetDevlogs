"use client";

import { useActionState } from "react";
import { login } from "./actions";

export default function LoginPage() {
  const [error, action, pending] = useActionState(login, null);
  return (
    <form action={action} className="mx-auto max-w-sm space-y-4">
      <h1 className="text-2xl font-bold">Connexion admin</h1>
      <input name="email" type="email" required placeholder="Email" autoComplete="email"
        className="w-full rounded-lg border border-border bg-transparent px-3 py-2" />
      <input name="password" type="password" required placeholder="Mot de passe" autoComplete="current-password"
        className="w-full rounded-lg border border-border bg-transparent px-3 py-2" />
      {error && <p className="text-sm text-red-600">{error}</p>}
      <button disabled={pending}
        className="w-full rounded-lg bg-foreground px-4 py-2 font-medium text-background disabled:opacity-50">
        {pending ? "…" : "Se connecter"}
      </button>
    </form>
  );
}
