import Link from "next/link";
import { Suspense } from "react";
import { requireAdmin } from "@/lib/auth";
import { logout } from "./actions";

export default function AdminLayout({ children }: LayoutProps<"/admin">) {
  return (
    <div className="space-y-8">
      <div className="flex items-center gap-4 rounded-lg border border-border px-4 py-2 text-sm">
        <Link href="/admin" className="font-semibold">Admin</Link>
        <Link href="/admin/new" className="text-muted hover:text-foreground">Nouveau post</Link>
        <form action={logout} className="ml-auto">
          <button className="text-muted hover:text-foreground">Déconnexion</button>
        </form>
      </div>
      <Suspense fallback={<p className="text-muted">Chargement…</p>}>
        <Guard>{children}</Guard>
      </Suspense>
    </div>
  );
}

async function Guard({ children }: { children: React.ReactNode }) {
  await requireAdmin();
  return <>{children}</>;
}
