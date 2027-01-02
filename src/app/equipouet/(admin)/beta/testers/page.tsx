import { Suspense } from "react";
import { ActionForm } from "@/components/ActionForm";
import { AgreementStatus } from "@/components/AgreementStatus";
import { Invitations } from "@/components/Invitations";
import { unconfirmedAccounts } from "@/lib/accounts";
import { requireAdmin } from "@/lib/auth";
import { getTesters } from "@/lib/beta";
import { formatDate } from "@/lib/posts";
import { deleteTester, setTesterAccess } from "../actions";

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
  const [testers, unconfirmed] = await Promise.all([getTesters(), unconfirmedAccounts()]);

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-black">Testers <span className="text-muted">({testers.length})</span></h1>
      <Invitations space="beta" />
      <p className="text-sm text-muted">Add the address of each tester to the Google Drive folder yourself.</p>

      {testers.map((t) => (
        <article key={t.user_id} className="card space-y-3 p-5">
          <p className="flex flex-wrap items-center gap-2">
            <span className="font-bold">{t.pseudo}</span>
            <span className="flex-1 text-sm text-muted">{t.network && `${t.network} · `}{t.email} · {formatDate(t.created_at)}</span>
            {unconfirmed.has(t.user_id) && <span className="tag">Email not confirmed</span>}
            {!t.active && <span className="tag">No access</span>}
          </p>
          <AgreementStatus space="beta" member={t} />
          <div className="flex flex-wrap items-start gap-3">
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
