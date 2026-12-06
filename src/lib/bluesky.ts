import "server-only";
import { AtpAgent, RichText } from "@atproto/api";
import { postPath, siteUrl } from "@/lib/posts";
import type { Post } from "@/lib/types";

// Posts the link on Bluesky with a link card.
export async function shareOnBluesky(post: Post, accroche?: string) {
  const identifier = process.env.BLUESKY_IDENTIFIER;
  const password = process.env.BLUESKY_APP_PASSWORD;
  if (!identifier || !password) throw new Error("Missing Bluesky credentials");

  const agent = new AtpAgent({ service: "https://bsky.social" });
  await agent.login({ identifier, password });

  const url = `${siteUrl()}${postPath(post)}`;
  const intro = (accroche?.trim() || `${post.kind === "guide" ? "New guide" : "New devlog post"}: ${post.title}`).slice(0, 250);
  const rt = new RichText({ text: `${intro}\n\n${url}` });
  await rt.detectFacets(agent);

  let thumb;
  if (post.cover_url) {
    try {
      const res = await fetch(post.cover_url);
      const type = res.headers.get("content-type") ?? "image/jpeg";
      const bytes = new Uint8Array(await res.arrayBuffer());
      if (res.ok && bytes.byteLength < 1_000_000) {
        const upload = await agent.uploadBlob(bytes, { encoding: type });
        thumb = upload.data.blob;
      }
    } catch {
      // no thumbnail, fine
    }
  }

  await agent.post({
    text: rt.text,
    facets: rt.facets,
    embed: {
      $type: "app.bsky.embed.external",
      external: {
        uri: url,
        title: post.title,
        description: post.excerpt,
        ...(thumb ? { thumb } : {}),
      },
    },
    createdAt: new Date().toISOString(),
  });
}
