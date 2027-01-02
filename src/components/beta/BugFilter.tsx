import Link from "next/link";
import { BUG_STATUSES, type BugStatus } from "@/lib/beta-labels";

export function BugFilter({ path, current }: Readonly<{ path: "/beta/bugs" | "/equipouet/beta/bugs"; current?: BugStatus }>) {
  const item = (href: string, label: string, active: boolean) => (
    <Link key={href} href={href} aria-current={active ? "page" : undefined}
      className={active ? "font-bold text-[var(--gold-bright)]" : "text-muted hover:text-foreground"}>
      {label}
    </Link>
  );
  return (
    <nav aria-label="Filter by status" className="flex flex-wrap gap-x-5 gap-y-1">
      {item(path, "All", !current)}
      {Object.entries(BUG_STATUSES).map(([status, label]) => item(`${path}?status=${status}`, label, status === current))}
    </nav>
  );
}
