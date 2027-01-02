import { cancelInvitation, createInvitation } from "@/app/equipouet/(admin)/invitations/actions";
import { ActionForm } from "@/components/ActionForm";
import type { Space } from "@/lib/agreements";
import { getPendingInvitations } from "@/lib/invitations";
import { formatDate } from "@/lib/posts";

// Admin only: creates invitation links and lists the ones nobody used yet.
export async function Invitations({ space }: Readonly<{ space: Space }>) {
  const invitations = await getPendingInvitations(space);
  return (
    <div className="card space-y-4 p-5">
      <ActionForm action={createInvitation} reset>
        <input type="hidden" name="space" value={space} />
        <label className="block">
          <span className="text-sm font-bold">Who is it for? (optional, only you see it)</span>
          <input name="note" maxLength={100} placeholder="Karlach, Discord" className="field mt-1" />
        </label>
        <button type="submit" className="btn btn-primary">Create an invitation link</button>
      </ActionForm>
      {invitations.length > 0 && (
        <ul aria-label="Pending invitations" className="space-y-2 border-t border-border pt-4">
          {invitations.map((i) => (
            <li key={i.id} className="flex flex-wrap items-center gap-3">
              <span className="flex-1">
                <span className="font-bold">{i.note || "No note"}</span>{" "}
                <span className="text-sm text-muted">· pending, expires {formatDate(i.expires_at)}</span>
              </span>
              <ActionForm action={cancelInvitation} className="space-y-2">
                <input type="hidden" name="id" value={i.id} />
                <button type="submit" className="btn !px-4 !py-1.5 text-sm">Cancel</button>
              </ActionForm>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
