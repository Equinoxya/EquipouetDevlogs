import type { MetadataRoute } from "next";
import { getPublishedPosts, postPath, siteUrl } from "@/lib/posts";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = siteUrl();
  const posts = await getPublishedPosts();
  return [
    ...["", "/devlog", "/guides", "/subscribe", "/privacy", "/legal"].map((path) => ({ url: `${base}${path}` })),
    ...posts.map((p) => ({ url: `${base}${postPath(p)}`, lastModified: p.updated_at })),
  ];
}
