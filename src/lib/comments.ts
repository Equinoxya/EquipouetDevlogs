import { cacheLife, cacheTag } from "next/cache";
import { createPublicClient } from "@/lib/supabase/public";

export const COMMENTS_TAG = "comments";

export type Comment = {
  id: string;
  post_id: string;
  author_name: string;
  body: string;
  approved: boolean;
  created_at: string;
  reply: string | null;
  replied_at: string | null;
};

// Approved comments of a post, oldest first. Refreshed when a comment is posted, approved or deleted.
export async function getApprovedComments(postId: string): Promise<Comment[]> {
  "use cache";
  cacheLife("hours");
  cacheTag(COMMENTS_TAG);
  const supabase = createPublicClient();
  if (!supabase) return [];
  const { data, error } = await supabase
    .from("comments")
    .select("id, post_id, author_name, body, approved, created_at, reply, replied_at")
    .eq("post_id", postId)
    .eq("approved", true)
    .order("created_at", { ascending: true });
  if (error) {
    console.error("getApprovedComments", error.message);
    return [];
  }
  return data as Comment[];
}
