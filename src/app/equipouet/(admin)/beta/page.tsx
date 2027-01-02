import { Suspense } from "react";
import { ActionForm } from "@/components/beta/ActionForm";
import { requireAdmin } from "@/lib/auth";
import { getSceneCounts, getScenes, getVersions, type BetaScene, type BetaVersion } from "@/lib/beta";
import { formatDate } from "@/lib/posts";
import { archiveScene, moveScene, saveScene, saveVersion } from "./actions";

export default function AdminBetaPage() {
  return (
    <Suspense fallback={<p>Loading…</p>}>
      <VersionsAndScenes />
    </Suspense>
  );
}

const SMALL = "btn !px-4 !py-1.5 text-sm";

async function VersionsAndScenes() {
  await requireAdmin();
  const [versions, scenes, archived] = await Promise.all([getVersions(), getScenes(), getScenes({ archived: true })]);
  const counts = versions.length ? await getSceneCounts(versions[0].id) : new Map<string, { ok: number; bug: number }>();

  return (
    <div className="space-y-10">
      <section className="space-y-4">
        <h1 className="text-2xl font-black">Versions</h1>
        <details className="card p-5" open={!versions.length}>
          <summary className="cursor-pointer font-bold">Publish a version</summary>
          <p className="mt-2 text-sm text-muted">Every scene goes back to &quot;To test&quot;. Past results are kept.</p>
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

      <section className="space-y-4">
        <h2 className="text-2xl font-black">Scenes</h2>
        <details className="card p-5" open={!scenes.length}>
          <summary className="cursor-pointer font-bold">Add a scene</summary>
          <SceneForm />
        </details>
        {scenes.map((s, i) => {
          const { ok, bug } = counts.get(s.id) ?? { ok: 0, bug: 0 };
          return (
            <article key={s.id} className="card p-5">
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="flex-1 font-bold">{s.title}</h3>
                <span className="tag">{ok} OK</span>
                <span className="tag">{bug} {bug === 1 ? "bug" : "bugs"}</span>
                <form action={moveScene} className="flex gap-2">
                  <input type="hidden" name="id" value={s.id} />
                  <button type="submit" name="direction" value="up" disabled={i === 0} aria-label={`Move ${s.title} up`} className={SMALL}>↑</button>
                  <button type="submit" name="direction" value="down" disabled={i === scenes.length - 1} aria-label={`Move ${s.title} down`} className={SMALL}>↓</button>
                </form>
                <ArchiveButton scene={s} />
              </div>
              <details className="mt-3">
                <summary className="cursor-pointer text-sm text-muted">Edit</summary>
                <SceneForm scene={s} />
              </details>
            </article>
          );
        })}
      </section>

      {archived.length > 0 && (
        <section className="space-y-4">
          <h2 className="text-xl font-black">Archived scenes</h2>
          {archived.map((s) => (
            <article key={s.id} className="card flex flex-wrap items-center gap-2 p-5">
              <h3 className="flex-1 font-bold">{s.title}</h3>
              <ArchiveButton scene={s} />
            </article>
          ))}
        </section>
      )}
    </div>
  );
}

function ArchiveButton({ scene }: Readonly<{ scene: BetaScene }>) {
  return (
    <form action={archiveScene}>
      <input type="hidden" name="id" value={scene.id} />
      <button type="submit" name="archived" value={String(!scene.archived)} className={SMALL}>{scene.archived ? "Restore" : "Archive"}</button>
    </form>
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

function SceneForm({ scene }: Readonly<{ scene?: BetaScene }>) {
  return (
    <ActionForm action={saveScene} reset={!scene} className="mt-4 space-y-3">
      {scene && <input type="hidden" name="id" value={scene.id} />}
      <label className="block">
        <span className="text-sm font-bold">Title</span>
        <input name="title" required maxLength={100} defaultValue={scene?.title} className="field mt-1" />
      </label>
      <label className="block">
        <span className="text-sm font-bold">Instructions</span>
        <textarea name="instructions" maxLength={2000} rows={3} defaultValue={scene?.instructions} className="field mt-1" />
      </label>
      <button type="submit" className="btn btn-primary">{scene ? "Save" : "Add"}</button>
    </ActionForm>
  );
}
