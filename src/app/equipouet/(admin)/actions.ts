"use server";

import { redirect } from "next/navigation";
import { updateTag } from "next/cache";
import { requireAdmin } from "@/lib/auth";
import { POSTS_TAG, slugify } from "@/lib/posts";
import { COMMENTS_TAG } from "@/lib/comments";
import { announcePost } from "@/lib/announce";
import { formatParis, parisLocalToIso } from "@/lib/paris-time";
import type { Post } from "@/lib/types";

export type SaveState = { ok?: boolean; messages: string[] };

export async function savePost(_prev: SaveState, formData: FormData): Promise<SaveState> {
  const { supabase } = await requireAdmin();

  const id = (formData.get("id") as string) || null;
  const title = String(formData.get("title") ?? "").trim();
  const slug = slugify(String(formData.get("slug") ?? "") || title);
  const intent = formData.get("intent"); // "draft" | "publish" | "unpublish" | "schedule" | "unschedule"
  const sendEmail = formData.get("send_email") === "on";
  const shareBluesky = formData.get("share_bluesky") === "on";
  const accroche = String(formData.get("accroche") ?? "");

  if (!title || !slug) return { messages: ["A title is required."] };

  const fields: Partial<Post> = {
    kind: formData.get("kind") === "guide" ? "guide" : "devlog",
    level: formData.get("kind") === "guide" ? parseLevel(formData.get("level")) : null,
    mood: formData.get("kind") === "guide" ? null : parseMood(formData.get("mood")),
    title,
    slug,
    excerpt: String(formData.get("excerpt") ?? "").trim(),
    content: String(formData.get("content") ?? ""),
    cover_url: String(formData.get("cover_url") ?? "").trim() || null,
    updated_at: new Date().toISOString(),
  };
  if (intent === "publish") {
    fields.published = true;
    fields.scheduled_at = null;
  }
  if (intent === "unpublish") fields.published = false;
  if (intent === "unschedule") fields.scheduled_at = null;
  if (intent === "schedule") {
    const rawAt = formData.get("scheduled_at");
    const at = typeof rawAt === "string" ? parisLocalToIso(rawAt) : null;
    if (!at) return { messages: ["Pick a date and time to schedule the post."] };
    if (new Date(at) <= new Date()) return { messages: ["The scheduled time must be in the future."] };
    fields.published = false;
    fields.scheduled_at = at;
  }
  // Remember the email / Bluesky choices, used when the scheduled post goes live.
  if (intent === "schedule" || intent === "draft") {
    fields.schedule_email = sendEmail;
    fields.schedule_bluesky = shareBluesky;
    fields.schedule_accroche = accroche.trim() || null;
  }

  let post: Post;
  if (id) {
    const { data: existing } = await supabase.from("posts").select("published_at").eq("id", id).single();
    if (intent === "publish" && !existing?.published_at) fields.published_at = new Date().toISOString();
    const { data, error } = await supabase.from("posts").update(fields).eq("id", id).select().single();
    if (error) return { messages: [`Error: ${error.message}`] };
    post = data as Post;
  } else {
    if (intent === "publish") fields.published_at = new Date().toISOString();
    const { data, error } = await supabase.from("posts").insert(fields).select().single();
    if (error) return { messages: [`Error: ${error.message}`] };
    post = data as Post;
  }

  const messages = [statusMessage(post, intent)];

  if (post.published) {
    messages.push(...(await announcePost(supabase, post, { email: sendEmail, bluesky: shareBluesky, accroche })));
  }

  updateTag(POSTS_TAG);

  // Redirect so the result message survives the form being remounted with fresh data.
  redirect(`/equipouet/${post.id}?msg=${encodeURIComponent(messages.join(" "))}`);
}

function parseLevel(v: FormDataEntryValue | null): Post["level"] {
  return v === "beginner" || v === "intermediate" || v === "advanced" ? v : null;
}

function parseMood(v: FormDataEntryValue | null): Post["mood"] {
  return v === "building" || v === "shipped" || v === "stuck" || v === "inspired" || v === "reflecting" ? v : null;
}

function statusMessage(post: Post, intent: FormDataEntryValue | null) {
  if (post.published) return "Post published.";
  if (post.scheduled_at) return `Scheduled for ${formatParis(post.scheduled_at)}.`;
  if (intent === "unschedule") return "Schedule cancelled, post is a draft.";
  return "Draft saved.";
}

export async function deletePost(formData: FormData) {
  const { supabase } = await requireAdmin();
  await supabase.from("posts").delete().eq("id", String(formData.get("id")));
  updateTag(POSTS_TAG);
  redirect("/equipouet");
}

const idField = (formData: FormData) => {
  const v = formData.get("id");
  return typeof v === "string" ? v : "";
};

export async function approveComment(formData: FormData) {
  const { supabase } = await requireAdmin();
  await supabase.from("comments").update({ approved: true }).eq("id", idField(formData));
  updateTag(COMMENTS_TAG);
}

export async function replyComment(formData: FormData) {
  const { supabase } = await requireAdmin();
  const raw = formData.get("reply");
  const reply = typeof raw === "string" ? raw.trim().slice(0, 2000) : "";
  // Empty reply removes it. Replying also publishes a pending comment.
  await supabase
    .from("comments")
    .update(reply ? { reply, replied_at: new Date().toISOString(), approved: true } : { reply: null, replied_at: null })
    .eq("id", idField(formData));
  updateTag(COMMENTS_TAG);
}

export async function deleteComment(formData: FormData) {
  const { supabase } = await requireAdmin();
  await supabase.from("comments").delete().eq("id", idField(formData));
  updateTag(COMMENTS_TAG);
}

export async function logout() {
  const { supabase } = await requireAdmin();
  await supabase.auth.signOut();
  redirect("/");
}
