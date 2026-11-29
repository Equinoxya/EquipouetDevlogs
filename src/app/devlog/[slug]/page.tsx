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
    <Suspense fallback={<p className="text-muted">Chargement…</p>}>
      <PostContent params={params} />
    </Suspense>
  );
}

async function PostContent({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const post = await getPublishedPost(slug);
  if (!post) notFound();

  // Contenu écrit uniquement par l'admin : on fait confiance au HTML généré.
  const html = await marked.parse(post.content);

  return (
    <article className="space-y-10">
      <header>
        <Link href="/devlog" className="text-sm text-muted hover:text-foreground">← Devlog</Link>
        <h1 className="mt-4 text-4xl font-bold tracking-tight">{post.title}</h1>
        <time className="mt-2 block text-muted">{formatDate(post.published_at)}</time>
      </header>
      {post.cover_url && (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={post.cover_url} alt="" className="w-full rounded-xl" />
      )}
      <div className="prose" dangerouslySetInnerHTML={{ __html: html }} />
      <footer className="space-y-6 border-t border-border pt-8">
        <KofiButton />
        <SubscribeForm />
      </footer>
    </article>
  );
}
