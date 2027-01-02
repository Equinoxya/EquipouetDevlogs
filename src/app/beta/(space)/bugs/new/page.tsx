import { Suspense } from "react";
import { BugForm } from "@/components/beta/BugForm";
import { requireTester } from "@/lib/auth";
import { getVersions } from "@/lib/beta";

export default function NewBugPage() {
  return (
    <Suspense fallback={<p>Loading…</p>}>
      <NewBug />
    </Suspense>
  );
}

async function NewBug() {
  await requireTester();
  const versions = await getVersions();
  if (!versions.length) return <p className="card px-5 py-6 text-muted">Nothing to test yet.</p>;

  return (
    <div className="space-y-5">
      <h1 className="text-2xl font-black">Report a bug</h1>
      <BugForm versions={versions.map(({ id, number }) => ({ id, number }))} />
    </div>
  );
}
