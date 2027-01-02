import { Suspense } from "react";
import { ActionForm } from "@/components/beta/ActionForm";
import { BugCard } from "@/components/beta/BugCard";
import { BugFilter } from "@/components/beta/BugFilter";
import { requireAdmin } from "@/lib/auth";
import { getBugs } from "@/lib/beta";
import { BUG_STATUSES, isBugStatus } from "@/lib/beta-labels";
import { deleteBug, updateBug } from "../actions";

export default function AdminBugsPage({ searchParams }: PageProps<"/equipouet/beta/bugs">) {
  return (
    <Suspense fallback={<p>Loading…</p>}>
      <Bugs searchParams={searchParams} />
    </Suspense>
  );
}

async function Bugs({ searchParams }: Readonly<Pick<PageProps<"/equipouet/beta/bugs">, "searchParams">>) {
  await requireAdmin();
  const { status: raw } = await searchParams;
  const status = typeof raw === "string" && isBugStatus(raw) ? raw : undefined;
  const bugs = await getBugs(status);

  return (
    <div className="space-y-5">
      <h1 className="text-2xl font-black">Bugs <span className="text-muted">({bugs.length})</span></h1>
      <BugFilter path="/equipouet/beta/bugs" current={status} />
      {bugs.map((b) => (
        <BugCard key={b.id} bug={{ ...b, reply: null }}>
          <ActionForm action={updateBug} className="mt-4 space-y-3 border-t border-border pt-4">
            <input type="hidden" name="id" value={b.id} />
            <label className="block">
              <span className="text-sm font-bold">Status</span>
              <select name="status" defaultValue={b.status} className="field mt-1">
                {Object.entries(BUG_STATUSES).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
              </select>
            </label>
            <label className="block">
              <span className="text-sm font-bold">Your reply</span>
              <textarea name="reply" maxLength={2000} rows={2} defaultValue={b.reply ?? ""} className="field mt-1" />
            </label>
            <button type="submit" className="btn btn-primary !px-4 !py-1.5 text-sm">Save</button>
          </ActionForm>
          <ActionForm action={deleteBug} confirm="Delete this bug and its screenshot?" className="mt-3 space-y-2">
            <input type="hidden" name="id" value={b.id} />
            <button type="submit" className="btn !px-4 !py-1.5 text-sm text-red-400">Delete</button>
          </ActionForm>
        </BugCard>
      ))}
      {!bugs.length && <p className="card px-5 py-6 text-muted">No bugs here.</p>}
    </div>
  );
}
