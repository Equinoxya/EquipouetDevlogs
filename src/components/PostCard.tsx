import Link from "next/link";
import { formatDate } from "@/lib/posts";
import type { Post } from "@/lib/types";

export function PostCard({ post }: { post: Post }) {
  return (
    <article>
      <Link href={`/devlog/${post.slug}`} className="group block">
        <time className="text-sm text-muted">{formatDate(post.published_at)}</time>
        <h3 className="mt-1 text-xl font-semibold group-hover:text-accent">{post.title}</h3>
        {post.excerpt && <p className="mt-1 text-muted">{post.excerpt}</p>}
      </Link>
    </article>
  );
}
