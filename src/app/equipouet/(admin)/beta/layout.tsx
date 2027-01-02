import Link from "next/link";

export default function AdminBetaLayout({ children }: LayoutProps<"/equipouet/beta">) {
  return (
    <div className="space-y-8">
      <nav aria-label="Beta" className="flex flex-wrap gap-x-5 gap-y-1 font-bold">
        <Link href="/equipouet/beta" className="text-muted hover:text-foreground">Versions and scenes</Link>
        <Link href="/equipouet/beta/testers" className="text-muted hover:text-foreground">Testers</Link>
        <Link href="/equipouet/beta/bugs" className="text-muted hover:text-foreground">Bugs</Link>
      </nav>
      {children}
    </div>
  );
}
