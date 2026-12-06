import Link from "next/link";
import { formatDate, postPath } from "@/lib/posts";
import { MOODS } from "@/lib/paths";
import { readingTime } from "@/lib/markdown";
import type { Post } from "@/lib/types";
import { MoodTag } from "./PostCard";

const monthLabel = (iso: string | null) =>
  iso ? new Date(iso).toLocaleDateString("en-US", { month: "long", year: "numeric", timeZone: "Europe/Paris" }) : "";

// Devlog posts as a vertical timeline, grouped by month.
export function Timeline({ posts }: { posts: Post[] }) {
  let lastMonth = "";
  return (
    <ol className="relative ml-2 border-l border-[var(--gold)]/30 pl-6 sm:ml-3 sm:pl-8">
      {posts.map((p) => {
        const month = monthLabel(p.published_at);
        const showMonth = month !== lastMonth;
        lastMonth = month;
        const color = p.mood ? MOODS[p.mood].color : "var(--gold)";
        return (
          <li key={p.id} className="relative pb-8 last:pb-0">
            {showMonth && (
              <p className="font-display -ml-6 mb-4 pl-6 text-sm font-bold uppercase tracking-[0.15em] text-muted sm:-ml-8 sm:pl-8">
                {month}
              </p>
            )}
            <span
              aria-hidden
              className="absolute -left-[calc(1.5rem+5px)] mt-[0.4rem] size-2.5 rotate-45 border border-[var(--background)] sm:-left-[calc(2rem+5px)]"
              style={{ background: color, boxShadow: `0 0 10px ${color}88`, top: showMonth ? "2.4rem" : 0 }}
            />
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 text-sm text-muted">
              <time className="font-semibold text-foreground">{formatDate(p.published_at)}</time>
              {p.mood && <MoodTag mood={p.mood} />}
              <span>{readingTime(p.content)} min read</span>
            </div>
            <Link
              href={postPath(p)}
              className="card card-link group mt-3 flex overflow-hidden"
              style={{ borderLeft: `2px solid ${color}` }}
            >
              {p.cover_url && (
                <div className="hidden w-48 shrink-0 overflow-hidden border-r border-border sm:block">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={p.cover_url} alt="" className="h-full w-full object-cover" />
                </div>
              )}
              <div className="min-w-0 p-4 sm:p-5">
                <h3 className="text-lg font-bold leading-snug group-hover:text-[var(--gold-bright)] sm:text-xl">{p.title}</h3>
                {p.excerpt && <p className="mt-1.5 line-clamp-2 text-muted">{p.excerpt}</p>}
              </div>
            </Link>
          </li>
        );
      })}
    </ol>
  );
}
