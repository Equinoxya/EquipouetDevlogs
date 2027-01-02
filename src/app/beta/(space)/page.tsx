import { Suspense } from "react";
import { requireTester } from "@/lib/auth";
import { getResults, getScenes, getVersions } from "@/lib/beta";
import type { SceneResult } from "@/lib/beta-labels";
import { renderMarkdown } from "@/lib/markdown";
import { formatDate } from "@/lib/posts";
import { setSceneResult } from "../actions";

export default function BetaPage() {
  return (
    <Suspense fallback={<p>Loading…</p>}>
      <Beta />
    </Suspense>
  );
}

const RESULTS: Record<SceneResult, string> = { ok: "OK", bug: "Bug" };

async function Beta() {
  const { tester } = await requireTester();
  const [version] = await getVersions();
  if (!version) return <p className="card px-5 py-6 text-muted">Nothing to test yet.</p>;
  const [scenes, results] = await Promise.all([getScenes(), getResults(tester.user_id, version.id)]);

  return (
    <div className="space-y-8">
      <section className="card space-y-4 p-6">
        <p className="text-sm text-muted">Current version · {formatDate(version.created_at)}</p>
        <h1 className="text-2xl font-black">{version.number}</h1>
        {version.notes && (
          <div className="prose" dangerouslySetInnerHTML={{ __html: renderMarkdown(version.notes).html }} />
        )}
        <a href={version.drive_url} target="_blank" rel="noreferrer" className="btn btn-primary">Download on Google Drive</a>
      </section>

      <section className="space-y-4">
        <h2 className="section-title">Scenes to test</h2>
        <p className="text-sm text-muted">{results.size ? `${scenes.filter((s) => results.has(s.id)).length} of ${scenes.length} tested` : "Pick a result once you've played a scene."}</p>
        {!scenes.length && <p className="card px-5 py-6 text-muted">No scenes yet.</p>}
        <ul className="space-y-3">
          {scenes.map((s) => {
            const result = results.get(s.id);
            return (
              <li key={s.id} className="card flex flex-wrap items-center gap-3 p-5">
                <div className="min-w-48 flex-1">
                  <h3 className="font-bold">{s.title}</h3>
                  {s.instructions && <p className="mt-1 whitespace-pre-line text-muted">{s.instructions}</p>}
                </div>
                <span className="tag">{result ? RESULTS[result] : "To test"}</span>
                <form action={setSceneResult} className="flex gap-2">
                  <input type="hidden" name="scene_id" value={s.id} />
                  <button type="submit" name="result" value="ok" aria-label={`${s.title}: OK`} className="btn !px-4 !py-1.5 text-sm">OK</button>
                  <button type="submit" name="result" value="bug" aria-label={`${s.title}: Bug`} className="btn !px-4 !py-1.5 text-sm">Bug</button>
                </form>
              </li>
            );
          })}
        </ul>
      </section>
    </div>
  );
}
