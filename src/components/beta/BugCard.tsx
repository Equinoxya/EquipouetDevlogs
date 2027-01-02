import { formatDate } from "@/lib/posts";
import { BUG_STATUSES, SEVERITIES } from "@/lib/beta-labels";
import type { BetaBug } from "@/lib/beta";
import { site } from "@/content/site";

export function BugCard({ bug, children }: Readonly<{ bug: BetaBug; children?: React.ReactNode }>) {
  return (
    <article id={`bug-${bug.id}`} className="card scroll-mt-20 p-5">
      <div className="flex flex-wrap items-center gap-2">
        <h2 className="flex-1 text-lg font-bold break-words">{bug.title}</h2>
        <span className="tag">{SEVERITIES[bug.severity]}</span>
        <span className="tag">{BUG_STATUSES[bug.status]}</span>
      </div>
      <p className="mt-1 text-sm text-muted">
        {bug.pseudo} · {bug.scene} · version {bug.version} · {formatDate(bug.created_at)}
      </p>
      <p className="mt-3 whitespace-pre-line break-words">{bug.description}</p>
      {bug.screenshotUrl && (
        <a href={bug.screenshotUrl} target="_blank" rel="noreferrer" className="mt-3 inline-block">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={bug.screenshotUrl} alt={`Screenshot: ${bug.title}`} loading="lazy" className="max-h-64 border border-border" />
        </a>
      )}
      {bug.reply && (
        <div className="mt-4 border-l-2 border-[var(--gold)] pl-4">
          <p className="font-bold text-[var(--gold-bright)]">{site.name}</p>
          <p className="mt-1 whitespace-pre-line break-words">{bug.reply}</p>
        </div>
      )}
      {children}
    </article>
  );
}
