import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import type { PostKind } from "@/lib/types";
import { notFound } from "next/navigation";
import { marked } from "marked";
import { formatDate, getPublishedPost, sectionPath } from "@/lib/posts";
import { site } from "@/content/site";
import { Avatar } from "@/components/Avatar";
import { SupportCard } from "@/components/Sidebar";
import { SubscribeForm } from "@/components/SubscribeForm";
import { Comments } from "@/components/Comments";

export async function postMetadata(slug: string, kind: PostKind): Promise<Metadata> {
  const post = await getPublishedPost(slug, kind);
  if (!post) return {};
  return {
    title: post.title,
    description: post.excerpt,
    openGraph: {
      title: post.title,
      description: post.excerpt,
      type: "article",
      images: post.cover_url ? [post.cover_url] : undefined,
    },
  };
}

export function PostView({ params, kind }: { params: Promise<{ slug: string }>; kind: PostKind }) {
  return (
    <Suspense fallback={<p className="mx-auto max-w-5xl px-4 py-8 text-muted">Loading…</p>}>
      <PostContent params={params} kind={kind} />
    </Suspense>
  );
}

async function PostContent({ params, kind }: { params: Promise<{ slug: string }>; kind: PostKind }) {
  const { slug } = await params;
  const post = await getPublishedPost(slug, kind);
  if (!post) notFound();

  // Content is written only by the admin, so the generated HTML is trusted.
  const html = await marked.parse(post.content);

  return (
    <div className="mx-auto grid max-w-5xl gap-6 px-4 py-8 lg:grid-cols-[1fr_320px]">
      <div className="min-w-0 space-y-6">
      <article className="card overflow-hidden">
        {post.cover_url && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={post.cover_url} alt="" className="aspect-[16/9] w-full object-cover" />
        )}
        <div className="p-6 sm:p-10">
          <Link href={sectionPath(kind)} className="text-sm font-bold text-muted hover:text-foreground">
            {kind === "guide" ? "Back to the guides" : "Back to the devlog"}
          </Link>
          <h1 className="mt-4 text-3xl font-black leading-tight tracking-tight sm:text-4xl">{post.title}</h1>
          <div className="mt-4 flex items-center gap-3">
            <Avatar size={40} />
            <div className="leading-tight">
              <p className="font-extrabold">{site.name}</p>
              <time className="text-sm text-muted">{formatDate(post.published_at)}</time>
            </div>
          </div>
          <div className="prose mt-8 max-w-[40rem]" dangerouslySetInnerHTML={{ __html: html }} />
        </div>
      </article>
      <Comments postId={post.id} />
      </div>
      <aside className="space-y-4 lg:sticky lg:top-20 lg:self-start">
        <SupportCard />
        <SubscribeForm />
      </aside>
    </div>
  );
}
