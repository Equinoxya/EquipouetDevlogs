import { createAdminClient } from "@/lib/supabase/admin";
import { sendCommentsDigest } from "@/lib/email";
import { site } from "@/content/site";

// Called every day at noon (Paris time) by Vercel Schedules (see vercel.json).
// Emails the site owner only when comments are waiting for approval.
export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || request.headers.get("authorization") !== `Bearer ${secret}`) {
    return new Response("Unauthorized", { status: 401 });
  }

  const { data, error } = await createAdminClient()
    .from("comments")
    .select("author_name, body, posts(title)")
    .eq("approved", false)
    .order("created_at", { ascending: true });
  if (error) return new Response(error.message, { status: 500 });

  const pending = (data ?? []) as unknown as Parameters<typeof sendCommentsDigest>[1];
  if (!pending.length) return Response.json({ sent: false, pending: 0 });

  await sendCommentsDigest(process.env.ADMIN_EMAIL || site.contact, pending);
  return Response.json({ sent: true, pending: pending.length });
}
