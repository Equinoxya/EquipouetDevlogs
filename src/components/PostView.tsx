import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import type { PostKind } from "@/lib/types";
import { notFound } from "next/navigation";
import { renderMarkdown, type TocItem } from "@/lib/markdown";
import { PostMeta } from "@/components/PostCard";
import { getPublishedPost, postPath, sectionPath, siteUrl } from "@/lib/posts";
import { getLikeCount } from "@/lib/likes";
import { site } from "@/content/site";
import { Avatar } from "@/components/Avatar";
import { SupportCard } from "@/components/Sidebar";
import { SubscribeForm } from "@/components/SubscribeForm";
import { Comments } from "@/components/Comments";
import { LikeButton } from "@/components/LikeButton";
import { PostNav } from "@/components/PostNav";
import { ShareButton } from "@/components/ShareButton";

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
  const { html, toc } = renderMarkdown(post.content);
  const showToc = toc.length >= 2;
  const likes = await getLikeCount(post.id);

  return (
    <div className="mx-auto grid max-w-5xl gap-6 px-4 py-8 lg:grid-cols-[1fr_320px]">
      <div className="min-w-0 space-y-6">
      <article className="card overflow-hidden">
        {post.cover_url && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={post.cover_url} alt="" className="aspect-[16/9] w-full border-b border-border object-cover" />
        )}
        <div className="p-6 sm:p-10">
          <Link href={sectionPath(kind)} className="text-sm font-bold uppercase tracking-[0.12em] text-muted hover:text-[var(--gold-bright)]">
            ← {kind === "guide" ? "Back to the guides" : "Back to the devlog"}
          </Link>
          <h1 className="mt-5 text-3xl font-bold leading-tight text-[var(--gold-bright)] sm:text-[2.6rem]">{post.title}</h1>
          <div className="mt-4 flex items-center gap-3">
            <Avatar size={40} className="border border-[var(--gold)]" />
            <div className="space-y-1 leading-tight">
              <p className="font-bold">{site.name}</p>
              <PostMeta post={post} />
            </div>
          </div>
          {showToc && (
            <details className="mt-8 border border-border bg-[var(--background)] p-4 lg:hidden">
              <summary className="font-display cursor-pointer text-sm font-bold uppercase tracking-[0.12em] text-[var(--gold-bright)]">Contents</summary>
              <TocList toc={toc} />
            </details>
          )}
          <div className="prose mt-8 max-w-[40rem]" dangerouslySetInnerHTML={{ __html: html }} />
          <div className="mt-10 flex flex-wrap items-start gap-3 border-t border-border pt-6">
            <LikeButton key={post.id} postId={post.id} initialCount={likes} />
            <ShareButton title={post.title} url={`${siteUrl()}${postPath(post)}`} />
          </div>
        </div>
      </article>
      <PostNav post={post} />
      <Comments postId={post.id} />
      </div>
      <aside className="space-y-4 lg:sticky lg:top-20 lg:self-start">
        {showToc && (
          <nav aria-label="Contents" className="card hidden p-5 lg:block">
            <h2 className="section-title">Contents</h2>
            <TocList toc={toc} />
          </nav>
        )}
        <SupportCard />
        <SubscribeForm />
      </aside>
    </div>
  );
}

function TocList({ toc }: { toc: TocItem[] }) {
  return (
    <ol className="mt-3 space-y-1.5 text-[0.95rem]">
      {toc.map((t) => (
        <li key={t.id} className={t.depth === 3 ? "pl-4 text-sm" : ""}>
          <a href={`#${t.id}`} className="text-muted hover:text-[var(--gold-bright)]">{t.text}</a>
        </li>
      ))}
    </ol>
  );
}
