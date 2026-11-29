import Link from "next/link";
import type { Post } from "@/lib/types";

// Date ISO courte, façon journal tenu à la main.
function shortDate(d: string | null) {
  return d ? d.slice(0, 10) : "";
}

export function PostCard({ post }: { post: Post }) {
  return (
    <li className="grid gap-x-4 sm:grid-cols-[6.5rem_1fr]">
      <time className="font-mono text-sm leading-[1.9] text-muted">{shortDate(post.published_at)}</time>
      <div>
        <Link href={`/devlog/${post.slug}`}>{post.title}</Link>
        {post.excerpt && <p className="text-muted">{post.excerpt}</p>}
      </div>
    </li>
  );
}
