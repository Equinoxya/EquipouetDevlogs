import { Suspense } from "react";
import { BugCard } from "@/components/beta/BugCard";
import { BugFilter } from "@/components/beta/BugFilter";
import { requireTester } from "@/lib/auth";
import { getBugs } from "@/lib/beta";
import { isBugStatus } from "@/lib/beta-labels";

export default function BetaBugsPage({ searchParams }: PageProps<"/beta/bugs">) {
  return (
    <Suspense fallback={<p>Loading…</p>}>
      <Bugs searchParams={searchParams} />
    </Suspense>
  );
}

async function Bugs({ searchParams }: Readonly<Pick<PageProps<"/beta/bugs">, "searchParams">>) {
  await requireTester();
  const { status: raw } = await searchParams;
  const status = typeof raw === "string" && isBugStatus(raw) ? raw : undefined;
  const bugs = await getBugs(status);

  return (
    <div className="space-y-5">
      <h1 className="text-2xl font-black">Bugs</h1>
      <BugFilter path="/beta/bugs" current={status} />
      {bugs.map((b) => <BugCard key={b.id} bug={b} />)}
      {!bugs.length && <p className="card px-5 py-6 text-muted">No bugs here.</p>}
    </div>
  );
}
