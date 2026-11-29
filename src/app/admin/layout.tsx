import Link from "next/link";
import { Suspense } from "react";
import { requireAdmin } from "@/lib/auth";
import { logout } from "./actions";

export default function AdminLayout({ children }: LayoutProps<"/admin">) {
  return (
    <div className="space-y-8">
      <div className="flex items-center gap-4 border-2 border-border px-3 py-1.5">
        <Link href="/admin" className="font-bold">Admin</Link>
        <Link href="/admin/new">New post</Link>
        <form action={logout} className="ml-auto">
          <button className="btn text-sm">Sign out</button>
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
