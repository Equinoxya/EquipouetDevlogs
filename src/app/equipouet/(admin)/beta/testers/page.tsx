import { Suspense } from "react";
import { ActionForm } from "@/components/ActionForm";
import { AgreementStatus } from "@/components/AgreementStatus";
import { requireAdmin } from "@/lib/auth";
import { getTesters } from "@/lib/beta";
import { formatDate } from "@/lib/posts";
import { deleteTester, inviteTester, resendInvite, setTesterAccess } from "../actions";

export default function AdminTestersPage() {
  return (
    <Suspense fallback={<p>Loading…</p>}>
      <Testers />
    </Suspense>
  );
}

const SMALL = "btn !px-4 !py-1.5 text-sm";

async function Testers() {
  await requireAdmin();
  const testers = await getTesters();

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-black">Testers <span className="text-muted">({testers.length})</span></h1>
      <ActionForm action={inviteTester} reset className="card space-y-3 p-5">
        <div className="grid gap-3 sm:grid-cols-2">
          <label className="block">
            <span className="text-sm font-bold">Email</span>
            <input name="email" type="email" required maxLength={254} className="field mt-1" />
          </label>
          <label className="block">
            <span className="text-sm font-bold">Nickname</span>
            <input name="pseudo" required maxLength={40} className="field mt-1" />
          </label>
        </div>
        <button type="submit" className="btn btn-primary">Invite</button>
        <p className="text-xs text-muted">The other testers see the nickname, never the email. Add the address to the Google Drive folder yourself.</p>
      </ActionForm>

      {testers.map((t) => (
        <article key={t.user_id} className="card space-y-3 p-5">
          <p className="flex flex-wrap items-center gap-2">
            <span className="font-bold">{t.pseudo}</span>
            <span className="flex-1 text-sm text-muted">{t.email} · {formatDate(t.created_at)}</span>
            {!t.active && <span className="tag">No access</span>}
          </p>
          <AgreementStatus space="beta" member={t} />
          <div className="flex flex-wrap items-start gap-3">
            {t.active && (
              <ActionForm action={resendInvite} className="space-y-2">
                <input type="hidden" name="id" value={t.user_id} />
                <button type="submit" className={SMALL}>Resend invitation</button>
              </ActionForm>
            )}
            <ActionForm action={setTesterAccess} className="space-y-2">
              <input type="hidden" name="id" value={t.user_id} />
              <button type="submit" name="active" value={String(!t.active)} className={SMALL}>{t.active ? "Remove access" : "Restore access"}</button>
            </ActionForm>
            <ActionForm action={deleteTester} confirm={`Delete ${t.pseudo}? Their bugs stay. Remember to remove them from the Google Drive folder.`} className="space-y-2">
              <input type="hidden" name="id" value={t.user_id} />
              <button type="submit" className={`${SMALL} text-red-400`}>Delete</button>
            </ActionForm>
          </div>
        </article>
      ))}
    </div>
  );
}
