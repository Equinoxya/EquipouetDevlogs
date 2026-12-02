import { revalidateTag } from "next/cache";
import { createAdminClient } from "@/lib/supabase/admin";
import { announcePost } from "@/lib/announce";
import { POSTS_TAG } from "@/lib/posts";
import type { Post } from "@/lib/types";

type AdminClient = ReturnType<typeof createAdminClient>;

// Called every 15 minutes by Vercel Schedules (see vercel.json).
// Publishes the posts whose scheduled time has passed, then emails / shares them if requested.
export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || request.headers.get("authorization") !== `Bearer ${secret}`) {
    return new Response("Unauthorized", { status: 401 });
  }

  const admin = createAdminClient();
  const now = new Date().toISOString();
  const { data: due, error } = await admin
    .from("posts")
    .select("id")
    .eq("published", false)
    .lte("scheduled_at", now);
  if (error) return new Response(error.message, { status: 500 });
  if (!due?.length) return Response.json({ published: 0 });

  const results = (await Promise.all(due.map(({ id }) => publishDuePost(admin, id, now))))
    .filter((r) => r !== null);

  if (results.length) revalidateTag(POSTS_TAG, { expire: 0 });
  return Response.json({ published: results.length, results });
}

async function publishDuePost(admin: AdminClient, id: string, now: string) {
  // Claim the post atomically, so two overlapping runs never publish (and email) it twice.
  const { data } = await admin
    .from("posts")
    .update({ published: true, published_at: now, scheduled_at: null, updated_at: now })
    .eq("id", id)
    .eq("published", false)
    .not("scheduled_at", "is", null)
    .select()
    .maybeSingle();
  if (!data) return null;

  const post = data as Post;
  const messages = await announcePost(admin, post, {
    email: post.schedule_email,
    bluesky: post.schedule_bluesky,
    accroche: post.schedule_accroche ?? undefined,
  });
  return { id, messages };
}
