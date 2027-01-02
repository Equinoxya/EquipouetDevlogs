import { Suspense } from "react";
import { requireTester } from "@/lib/auth";
import { getVersions } from "@/lib/beta";
import { renderMarkdown } from "@/lib/markdown";
import { formatDate } from "@/lib/posts";

export default function BetaPage() {
  return (
    <Suspense fallback={<p>Loading…</p>}>
      <Beta />
    </Suspense>
  );
}

async function Beta() {
  await requireTester();
  const [version] = await getVersions();
  if (!version) return <p className="card px-5 py-6 text-muted">Nothing to test yet.</p>;

  return (
    <section className="card space-y-4 p-6">
      <p className="text-sm text-muted">Current version · {formatDate(version.created_at)}</p>
      <h1 className="text-2xl font-black">{version.number}</h1>
      {version.notes && (
        <div className="prose" dangerouslySetInnerHTML={{ __html: renderMarkdown(version.notes).html }} />
      )}
      <a href={version.drive_url} target="_blank" rel="noreferrer" className="btn btn-primary">Download on Google Drive</a>
    </section>
  );
}
