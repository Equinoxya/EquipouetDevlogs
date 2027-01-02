import { Suspense } from "react";
import { BugForm } from "@/components/beta/BugForm";
import { requireTester } from "@/lib/auth";
import { getScenes, getVersions } from "@/lib/beta";

export default function NewBugPage({ searchParams }: PageProps<"/beta/bugs/new">) {
  return (
    <Suspense fallback={<p>Loading…</p>}>
      <NewBug searchParams={searchParams} />
    </Suspense>
  );
}

async function NewBug({ searchParams }: Readonly<Pick<PageProps<"/beta/bugs/new">, "searchParams">>) {
  await requireTester();
  const [{ scene }, scenes, versions] = await Promise.all([searchParams, getScenes(), getVersions()]);
  if (!versions.length) return <p className="card px-5 py-6 text-muted">Nothing to test yet.</p>;
  const sceneId = scenes.find((s) => s.id === scene)?.id;

  return (
    <div className="space-y-5">
      <h1 className="text-2xl font-black">Report a bug</h1>
      {/* The key applies the scene picked on the previous page. */}
      <BugForm
        key={sceneId ?? "other"}
        sceneId={sceneId}
        scenes={scenes.map(({ id, title }) => ({ id, title }))}
        versions={versions.map(({ id, number }) => ({ id, number }))}
      />
    </div>
  );
}
