import Link from "next/link";
import { getPublishedPosts, postPath } from "@/lib/posts";
import type { Post } from "@/lib/types";

// Links to the older and newer posts of the same section.
export async function PostNav({ post }: Readonly<{ post: Post }>) {
  const posts = await getPublishedPosts(undefined, post.kind); // newest first
  const index = posts.findIndex((p) => p.id === post.id);
  if (index === -1) return null;
  const newer = posts[index - 1];
  const older = posts[index + 1];
  if (!newer && !older) return null;

  return (
    <nav aria-label="More posts" className="grid gap-4 sm:grid-cols-2">
      {older && <NavCard post={older} label="← Previous" />}
      {newer && <NavCard post={newer} label="Next →" className="sm:col-start-2 sm:text-right" />}
    </nav>
  );
}

function NavCard({ post, label, className = "" }: Readonly<{ post: Post; label: string; className?: string }>) {
  return (
    <Link href={postPath(post)} className={`card card-link group block p-5 transition-colors ${className}`}>
      <span className="text-sm font-bold uppercase tracking-[0.12em] text-muted">{label}</span>
      <span className="font-display mt-1.5 block font-bold leading-snug group-hover:text-[var(--gold-bright)]">{post.title}</span>
    </Link>
  );
}
