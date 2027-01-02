import { redirect } from "next/navigation";
import { Suspense } from "react";
import { acceptAgreement } from "@/app/agreement/actions";
import { ActionForm } from "@/components/ActionForm";
import { AGREEMENTS, type Space } from "@/lib/agreements";
import { requireMember } from "@/lib/auth";
import { renderMarkdown } from "@/lib/markdown";

type Props = Readonly<{ space: Space; signOut: () => Promise<void> }>;

// Page shown before a private space, until its agreement is accepted.
export function Agreement(props: Props) {
  return (
    <div className="mx-auto max-w-3xl px-4 py-8">
      <Suspense fallback={<p>Loading…</p>}>
        <AgreementCard {...props} />
      </Suspense>
    </div>
  );
}

async function AgreementCard({ space, signOut }: Props) {
  const { agreed } = await requireMember(space);
  if (agreed) redirect(`/${space}`);
  const agreement = AGREEMENTS[space];

  return (
    <article className="card space-y-6 p-6 sm:p-10">
      <p className="border border-[var(--gold)]/40 bg-[var(--gold)]/10 px-4 py-3 font-semibold">
        You must accept this agreement to access {agreement.space}.
      </p>
      <h1 className="text-2xl font-bold">{agreement.title}</h1>
      <div className="prose" dangerouslySetInnerHTML={{ __html: renderMarkdown(agreement.text).html }} />
      <ActionForm action={acceptAgreement}>
        <input type="hidden" name="space" value={space} />
        <input type="hidden" name="version" value={agreement.version} />
        <label className="flex items-start gap-3 font-semibold">
          <input name="agree" type="checkbox" className="mt-1.5 size-4 shrink-0 accent-[var(--gold)]" />
          I have read these rules and I agree to follow them.
        </label>
        <button type="submit" className="btn btn-primary">Accept and continue</button>
      </ActionForm>
      <form action={signOut}>
        <button type="submit" className="btn !px-4 !py-1.5 text-sm">Sign out</button>
      </form>
    </article>
  );
}
