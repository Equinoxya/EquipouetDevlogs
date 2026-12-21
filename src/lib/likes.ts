import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { createAdminClient } from "@/lib/supabase/admin";

export const likesTag = (postId: string) => `likes-${postId}`;

// Like ids stay private, so the count is read with the secret key. Null if it can't be read.
export async function countLikes(postId: string): Promise<number | null> {
  if (!process.env.NEXT_PUBLIC_SUPABASE_URL || !process.env.SUPABASE_SECRET_KEY) return null;
  const { count, error } = await createAdminClient()
    .from("likes")
    .select("id", { count: "exact", head: true })
    .eq("post_id", postId);
  if (error) {
    console.error("countLikes", error.message);
    return null;
  }
  return count ?? 0;
}

// Refreshed when the post is liked or unliked.
export async function getLikeCount(postId: string): Promise<number> {
  "use cache";
  cacheLife("hours");
  cacheTag(likesTag(postId));
  return (await countLikes(postId)) ?? 0;
}
