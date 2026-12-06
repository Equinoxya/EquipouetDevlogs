import { cacheLife, cacheTag } from "next/cache";
import { createPublicClient } from "@/lib/supabase/public";
import type { Post, PostKind } from "@/lib/types";

export { slugify } from "@/lib/slugify";
export { postPath, sectionPath } from "@/lib/paths";

export const POSTS_TAG = "posts";

export async function getPublishedPosts(limit?: number, kind?: PostKind): Promise<Post[]> {
  "use cache";
  cacheLife("hours");
  cacheTag(POSTS_TAG);
  const supabase = createPublicClient();
  if (!supabase) return [];
  let query = supabase
    .from("posts")
    .select("*")
    .eq("published", true)
    .order("published_at", { ascending: false });
  if (kind) query = query.eq("kind", kind);
  if (limit) query = query.limit(limit);
  const { data, error } = await query;
  if (error) {
    console.error("getPublishedPosts", error.message);
    return [];
  }
  return data as Post[];
}

export async function getPublishedPost(slug: string, kind?: PostKind): Promise<Post | null> {
  "use cache";
  cacheLife("hours");
  cacheTag(POSTS_TAG);
  const supabase = createPublicClient();
  if (!supabase) return null;
  const { data } = await supabase
    .from("posts")
    .select("*")
    .eq("slug", slug)
    .eq("published", true)
    .eq("kind", kind ?? "devlog")
    .maybeSingle();
  return (data as Post) ?? null;
}

export function formatDate(iso: string | null) {
  if (!iso) return "";
  return new Date(iso).toLocaleDateString("en-US", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

export const siteUrl = () =>
  (process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000").replace(/\/$/, "");
