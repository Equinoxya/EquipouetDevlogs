import Link from "next/link";
import { formatDate } from "@/lib/posts";
import type { Post } from "@/lib/types";

export function PostCard({ post }: { post: Post }) {
  return (
    <article className="card overflow-hidden">
      <Link href={`/devlog/${post.slug}`} className="group block">
        {post.cover_url && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={post.cover_url} alt="" className="aspect-[16/9] w-full object-cover" />
        )}
        <div className="p-5 sm:p-6">
          <time className="text-sm font-semibold text-muted">{formatDate(post.published_at)}</time>
          <h3 className="mt-1 text-xl font-extrabold leading-snug group-hover:underline group-hover:decoration-accent group-hover:decoration-[3px] group-hover:underline-offset-4">
            {post.title}
          </h3>
          {post.excerpt && <p className="mt-2 text-muted">{post.excerpt}</p>}
          <span className="mt-4 inline-block text-sm font-extrabold">Read the post</span>
        </div>
      </Link>
    </article>
  );
}
