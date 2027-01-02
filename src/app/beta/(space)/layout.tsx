import Link from "next/link";
import { Suspense } from "react";
import { requireTester, spacesOf } from "@/lib/auth";
import { leaveBeta } from "../actions";

export default function BetaSpaceLayout({ children }: LayoutProps<"/beta">) {
  return (
    <div className="mx-auto max-w-3xl space-y-8 px-4 py-8">
      <div className="card flex flex-wrap items-center gap-x-5 gap-y-2 px-4 py-2 font-bold">
        <Link href="/beta" className="font-black">Beta</Link>
        <Link href="/beta/bugs" className="text-muted hover:text-foreground">Bugs</Link>
        <Link href="/beta/bugs/new" className="text-muted hover:text-foreground">Report a bug</Link>
        <Suspense>
          <TranslateLink />
        </Suspense>
        <form action={leaveBeta} className="ml-auto">
          <button type="submit" className="btn !px-4 !py-1.5 text-sm">Sign out</button>
        </form>
      </div>
      <Suspense fallback={<p>Loading…</p>}>
        <Guard>{children}</Guard>
      </Suspense>
    </div>
  );
}

async function Guard({ children }: Readonly<{ children: React.ReactNode }>) {
  await requireTester();
  return <>{children}</>;
}

async function TranslateLink() {
  const { tester } = await requireTester();
  const { translator } = await spacesOf(tester.user_id);
  return translator && <Link href="/translate" className="text-muted hover:text-foreground">Translate</Link>;
}
