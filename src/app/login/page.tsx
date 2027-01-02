import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { ActionForm } from "@/components/ActionForm";
import { homeOf } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { login } from "./actions";

export default function LoginPage() {
  return (
    <div className="card mx-auto mt-12 max-w-sm space-y-4 p-8">
      <h1 className="text-2xl font-bold">Sign in</h1>
      <p className="text-muted">For beta testers and translators. Accounts are by invitation only.</p>
      <ActionForm action={login}>
        <input name="email" type="email" required maxLength={254} placeholder="Email" aria-label="Email" autoComplete="email" className="field" />
        <input name="password" type="password" required placeholder="Password" aria-label="Password" autoComplete="current-password" className="field" />
        <button type="submit" className="btn btn-dark w-full">Sign in</button>
      </ActionForm>
      <p className="text-center text-sm">
        <Link href="/login/forgot" className="text-muted underline hover:text-foreground">Forgot your password?</Link>
      </p>
      <Suspense>
        <SkipIfSignedIn />
      </Suspense>
    </div>
  );
}

// Someone already signed in goes straight to their space.
async function SkipIfSignedIn() {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  const home = data && (await homeOf(data.claims.sub, data.claims));
  if (home) redirect(home);
  return null;
}
