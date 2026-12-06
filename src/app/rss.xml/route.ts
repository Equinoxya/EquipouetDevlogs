import { getPublishedPosts, postPath, siteUrl } from "@/lib/posts";
import { site } from "@/content/site";

const esc = (s: string) =>
  s.replace(/[<>&'"]/g, (c) => ({ "<": "&lt;", ">": "&gt;", "&": "&amp;", "'": "&apos;", '"': "&quot;" })[c]!);

export async function GET() {
  const posts = await getPublishedPosts(30);
  const base = siteUrl();
  const items = posts
    .map(
      (p) => `<item>
  <title>${esc(p.title)}</title>
  <link>${base}${postPath(p)}</link>
  <guid>${base}${postPath(p)}</guid>
  <pubDate>${new Date(p.published_at ?? p.created_at).toUTCString()}</pubDate>
  <description>${esc(p.excerpt)}</description>
</item>`,
    )
    .join("\n");

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0"><channel>
<title>${esc(site.name)} — Devlog</title>
<link>${base}/devlog</link>
<description>${esc(site.tagline)}</description>
<language>en</language>
${items}
</channel></rss>`;

  return new Response(xml, { headers: { "Content-Type": "application/rss+xml; charset=utf-8" } });
}
