import type { MetadataRoute } from "next";
import { mods } from "@/content/mods";
import { modPath } from "@/lib/mods";
import { getPublishedPosts, postPath, siteUrl } from "@/lib/posts";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = siteUrl();
  const posts = await getPublishedPosts();
  return [
    ...["", "/mods", ...mods.map(modPath), "/devlog", "/guides", "/subscribe", "/privacy", "/legal"].map((path) => ({ url: `${base}${path}` })),
    ...posts.map((p) => ({ url: `${base}${postPath(p)}`, lastModified: p.updated_at })),
  ];
}
