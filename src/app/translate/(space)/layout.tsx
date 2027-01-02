import Link from "next/link";
import { Suspense } from "react";
import { requireTranslator, spacesOf } from "@/lib/auth";
import { leaveTranslate } from "../actions";

export default function TranslateSpaceLayout({ children }: LayoutProps<"/translate">) {
  return (
    <div className="mx-auto max-w-3xl space-y-8 px-4 py-8">
      <div className="card flex flex-wrap items-center gap-x-5 gap-y-2 px-4 py-2 font-bold">
        <Link href="/translate" className="font-black">Translate</Link>
        <Suspense>
          <BetaLink />
        </Suspense>
        <form action={leaveTranslate} className="ml-auto">
          <button type="submit" className="btn !px-4 !py-1.5 text-sm">Sign out</button>
        </form>
      </div>
      {children}
    </div>
  );
}

async function BetaLink() {
  const { translator } = await requireTranslator();
  const { tester } = await spacesOf(translator.user_id);
  return tester && <Link href="/beta" className="text-muted hover:text-foreground">Beta</Link>;
}
