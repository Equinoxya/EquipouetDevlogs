import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { sendPostToSubscribers } from "@/lib/email";
import { shareOnBluesky } from "@/lib/bluesky";
import type { Post } from "@/lib/types";

// Emails subscribers and/or shares on Bluesky (each at most once per post).
// Returns human-readable result messages.
export async function announcePost(
  supabase: SupabaseClient,
  post: Post,
  opts: { email: boolean; bluesky: boolean; accroche?: string },
): Promise<string[]> {
  const messages: string[] = [];

  if (opts.email && !post.emailed_at) {
    try {
      const n = await sendPostToSubscribers(post);
      await supabase.from("posts").update({ emailed_at: new Date().toISOString() }).eq("id", post.id);
      messages.push(`Emailed ${n} subscriber(s).`);
    } catch (e) {
      console.error("email failed", e);
      messages.push(`Email sending failed: ${(e as Error).message}`);
    }
  }

  if (opts.bluesky && !post.bluesky_posted_at) {
    try {
      await shareOnBluesky(post, opts.accroche);
      await supabase.from("posts").update({ bluesky_posted_at: new Date().toISOString() }).eq("id", post.id);
      messages.push("Shared on Bluesky.");
    } catch (e) {
      console.error("bluesky failed", e);
      messages.push(`Bluesky sharing failed: ${(e as Error).message}`);
    }
  }

  return messages;
}
