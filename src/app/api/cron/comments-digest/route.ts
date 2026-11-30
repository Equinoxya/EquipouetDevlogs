import { createAdminClient } from "@/lib/supabase/admin";
import { sendCommentsDigest } from "@/lib/email";
import { site } from "@/content/site";

// Called several times a day (Paris time) by Vercel Schedules (see vercel.json).
// Emails the site owner the comments posted since the last email, if any.
export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || request.headers.get("authorization") !== `Bearer ${secret}`) {
    return new Response("Unauthorized", { status: 401 });
  }

  const admin = createAdminClient();
  const { data, error } = await admin
    .from("comments")
    .select("id, author_name, body, posts(title)")
    .eq("notified", false)
    .order("created_at", { ascending: true });
  if (error) return new Response(error.message, { status: 500 });

  const fresh = (data ?? []) as unknown as ({ id: string } & Parameters<typeof sendCommentsDigest>[1][number])[];
  if (!fresh.length) return Response.json({ sent: false, count: 0 });

  await sendCommentsDigest(process.env.ADMIN_EMAIL || site.contact, fresh);
  const { error: markError } = await admin
    .from("comments")
    .update({ notified: true })
    .in("id", fresh.map((c) => c.id));
  if (markError) return new Response(markError.message, { status: 500 });
  return Response.json({ sent: true, count: fresh.length });
}
