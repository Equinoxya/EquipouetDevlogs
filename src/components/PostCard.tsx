import Link from "next/link";
import { formatDate, postPath } from "@/lib/posts";
import { LEVELS, MOODS } from "@/lib/paths";
import { readingTime } from "@/lib/markdown";
import type { Post } from "@/lib/types";

export function MoodTag({ mood }: { mood: NonNullable<Post["mood"]> }) {
  const m = MOODS[mood];
  return (
    <span className="tag" style={{ color: m.color, borderColor: `${m.color}66`, background: `${m.color}14` }}>
      <span aria-hidden className="size-1.5 rotate-45" style={{ background: m.color }} />
      {m.label}
    </span>
  );
}

export function PostMeta({ post }: { post: Post }) {
  return (
    <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 text-sm text-muted">
      {post.kind === "guide" && <span className="tag">Guide</span>}
      {post.level && <span className="tag">{LEVELS[post.level]}</span>}
      {post.mood && <MoodTag mood={post.mood} />}
      <time>{formatDate(post.published_at)}</time>
      <span aria-hidden>·</span>
      <span>{readingTime(post.content)} min read</span>
    </div>
  );
}

type Variant = "featured" | "default" | "compact";

export function PostCard({ post, variant = "default" }: { post: Post; variant?: Variant }) {
  const compact = variant === "compact";
  const title =
    variant === "featured" ? "text-2xl sm:text-3xl" : compact ? "text-lg" : "text-xl sm:text-2xl";
  return (
    <article className="card card-link group overflow-hidden transition-colors">
      <Link href={postPath(post)} className="block h-full">
        {post.cover_url && (
          <div className="overflow-hidden border-b border-border">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={post.cover_url} alt="" className={`w-full object-cover ${compact ? "aspect-[16/9]" : "aspect-[2/1]"}`} />
          </div>
        )}
        <div className={compact ? "p-4" : "p-5 sm:p-7"}>
          <PostMeta post={post} />
          <h3 className={`mt-2 font-bold leading-snug text-foreground group-hover:text-[var(--gold-bright)] ${title}`}>
            {post.title}
          </h3>
          {post.excerpt && (
            <p className={`mt-2 text-muted ${compact ? "line-clamp-2 text-[0.95rem]" : ""}`}>{post.excerpt}</p>
          )}
          {!compact && (
            <span className="mt-4 inline-block text-sm font-bold uppercase tracking-[0.12em] text-[var(--gold)]">
              {post.kind === "guide" ? "Read the guide" : "Read the post"} →
            </span>
          )}
        </div>
      </Link>
    </article>
  );
}
