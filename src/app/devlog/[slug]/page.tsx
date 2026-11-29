import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import { marked } from "marked";
import { formatDate, getPublishedPost } from "@/lib/posts";
import { KofiButton } from "@/components/KofiButton";
import { SubscribeForm } from "@/components/SubscribeForm";

export async function generateMetadata({ params }: PageProps<"/devlog/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const post = await getPublishedPost(slug);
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

export default function PostPage({ params }: PageProps<"/devlog/[slug]">) {
  return (
    <Suspense fallback={<p>Loading…</p>}>
      <PostContent params={params} />
    </Suspense>
  );
}

async function PostContent({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const post = await getPublishedPost(slug);
  if (!post) notFound();

  // Content is written only by the admin, so the generated HTML is trusted.
  const html = await marked.parse(post.content);

  return (
    <article className="space-y-8">
      <header>
        <h1 className="text-[2.2rem] font-bold leading-tight">{post.title}</h1>
        <p className="mt-2 italic text-muted">Posted on <time>{formatDate(post.published_at)}</time></p>
        <hr className="mt-4" />
      </header>
      {post.cover_url && (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={post.cover_url} alt="" className="w-full border border-border" />
      )}
      <div className="prose" dangerouslySetInnerHTML={{ __html: html }} />
      <footer className="space-y-8">
        <hr />
        <p><Link href="/devlog">Back to the devlog</Link></p>
        <KofiButton />
        <SubscribeForm />
      </footer>
    </article>
  );
}
