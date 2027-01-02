import { Suspense } from "react";
import { ActionForm } from "@/components/ActionForm";
import { PasswordFields } from "@/components/PasswordFields";
import { findInvitation } from "@/lib/invitations";
import { LANGUAGES, NETWORKS } from "@/lib/join-labels";
import { createClient } from "@/lib/supabase/server";
import { getLanguages, getTranslators } from "@/lib/translate";
import { ChoiceField } from "../ChoiceField";
import { join, switchAccount } from "../actions";

// Opening the page doesn't use the invitation: chats open links on their own to preview them.
export default function JoinPage({ params }: PageProps<"/join/[token]">) {
  return (
    <Suspense fallback={<p>Loading…</p>}>
      <Join params={params} />
    </Suspense>
  );
}

async function Join({ params }: Readonly<Pick<PageProps<"/join/[token]">, "params">>) {
  const { token } = await params;
  const supabase = await createClient();
  const [{ data }, invitation] = await Promise.all([supabase.auth.getClaims(), findInvitation(token)]);
  if (!invitation) {
    return (
      <>
        <h1 className="text-2xl font-bold">Invitation</h1>
        <p>This invitation is no longer valid. Ask Equipouet for a new one.</p>
      </>
    );
  }

  const beta = invitation.space === "beta";
  const email = data?.claims.email;
  return (
    <>
      <h1 className="text-2xl font-bold">{beta ? "Join the beta" : "Join the translators"}</h1>
      <p className="text-muted">
        {beta ? "Test Gortash Romance before everyone else." : "Translate Gortash Romance into your language."}
        {!email && " Create your account to start."}
      </p>
      {email && (
        <form action={switchAccount} className="space-y-3 border border-[var(--gold)]/40 bg-[var(--gold)]/10 px-4 py-3">
          <input type="hidden" name="token" value={token} />
          <p>
            You&apos;re already signed in as <strong className="break-words">{email}</strong>. This access will be added to that account, so you
            don&apos;t need a new password.
          </p>
          <button type="submit" className="btn !px-4 !py-1.5 text-sm">Use another account</button>
        </form>
      )}
      <ActionForm action={join}>
        <input type="hidden" name="token" value={token} />
        <ChoiceField name="network" label="Network" choices={NETWORKS} otherLabel="Which network?" />
        <label className="block">
          <span className="text-sm font-bold">Nickname</span>
          <input name="pseudo" required maxLength={40} aria-describedby="pseudo-help" className="field mt-1" />
        </label>
        <p id="pseudo-help" className="text-sm text-muted">
          The nickname Equipouet knows you by on this network, so she can contact you if there&apos;s a problem. Other members see your
          nickname, never your network or your email.
        </p>
        {!beta && <LanguageField />}
        {!email && (
          <>
            <label className="block">
              <span className="text-sm font-bold">Email</span>
              <input name="email" type="email" required maxLength={254} autoComplete="email" aria-describedby="email-help" className="field mt-1" />
            </label>
            <p id="email-help" className="text-sm text-muted">
              To sign in and to recover your password.{beta && " Use the address of your Google account: the mod is shared on Google Drive."}
            </p>
            <PasswordFields />
          </>
        )}
        <button type="submit" className="btn btn-primary w-full">{email ? "Add this access" : "Create my account"}</button>
      </ActionForm>
      {!email && <p className="text-sm text-muted">Already have an account? Sign in first, then open this link again.</p>}
    </>
  );
}

async function LanguageField() {
  const [languages, translators] = await Promise.all([getLanguages(), getTranslators()]);
  const known = new Map([...LANGUAGES, ...languages.map((l) => l.name)].map((name) => [name.toLowerCase(), name]));
  const taken = translators.filter((t) => t.active).map((t) => t.languages.name);
  return <ChoiceField name="language" label="Language you will translate into" choices={[...known.values()].sort()} taken={taken} otherLabel="Which language?" />;
}
