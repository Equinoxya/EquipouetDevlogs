import { Suspense } from "react";
import { ActionForm } from "@/components/ActionForm";
import { requireAdmin } from "@/lib/auth";
import { getVersions, type BetaVersion } from "@/lib/beta";
import { formatDate } from "@/lib/posts";
import { saveVersion } from "./actions";

export default function AdminBetaPage() {
  return (
    <Suspense fallback={<p>Loading…</p>}>
      <Versions />
    </Suspense>
  );
}

async function Versions() {
  await requireAdmin();
  const versions = await getVersions();

  return (
    <section className="space-y-4">
      <h1 className="text-2xl font-black">Versions</h1>
      <details className="card p-5" open={!versions.length}>
        <summary className="cursor-pointer font-bold">Publish a version</summary>
        <VersionForm />
      </details>
      {versions.map((v, i) => (
        <details key={v.id} className="card p-5">
          <summary className="cursor-pointer font-bold">
            {v.number} <span className="font-normal text-muted">· {formatDate(v.created_at)}</span> {i === 0 && <span className="tag">Current</span>}
          </summary>
          <VersionForm version={v} />
        </details>
      ))}
    </section>
  );
}

function VersionForm({ version }: Readonly<{ version?: BetaVersion }>) {
  return (
    <ActionForm action={saveVersion} reset={!version} className="mt-4 space-y-3">
      {version && <input type="hidden" name="id" value={version.id} />}
      <label className="block">
        <span className="text-sm font-bold">Number</span>
        <input name="number" required maxLength={40} defaultValue={version?.number} placeholder="0.9.1" className="field mt-1" />
      </label>
      <label className="block">
        <span className="text-sm font-bold">Google Drive link</span>
        <input name="drive_url" type="url" required defaultValue={version?.drive_url} placeholder="https://drive.google.com/…" className="field mt-1" />
      </label>
      <label className="block">
        <span className="text-sm font-bold">What&apos;s new (Markdown)</span>
        <textarea name="notes" maxLength={10000} rows={5} defaultValue={version?.notes} className="field mt-1" />
      </label>
      <button type="submit" className="btn btn-primary">{version ? "Save" : "Publish"}</button>
    </ActionForm>
  );
}
