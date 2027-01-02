import Link from "next/link";
import { Suspense } from "react";
import { requireAdmin } from "@/lib/auth";
import { logout } from "./actions";

export default function AdminLayout({ children }: LayoutProps<"/equipouet">) {
  return (
    <div className="mx-auto max-w-3xl space-y-8 px-4 py-8">
      <div className="card flex flex-wrap items-center gap-x-5 gap-y-2 px-4 py-2 font-bold">
        <Link href="/equipouet" className="font-black">Admin</Link>
        <Link href="/equipouet/new" className="text-muted hover:text-foreground">New post</Link>
        <Link href="/equipouet/comments" className="text-muted hover:text-foreground">Comments</Link>
        <Link href="/equipouet/beta" className="text-muted hover:text-foreground">Beta</Link>
        <Link href="/equipouet/translations" className="text-muted hover:text-foreground">Translations</Link>
        <form action={logout} className="ml-auto">
          <button className="btn !px-4 !py-1.5 text-sm">Sign out</button>
        </form>
      </div>
      <Suspense fallback={<p>Loading…</p>}>
        <Guard>{children}</Guard>
      </Suspense>
    </div>
  );
}

async function Guard({ children }: { children: React.ReactNode }) {
  await requireAdmin();
  return <>{children}</>;
}
