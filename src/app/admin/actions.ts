"use server";

import { redirect } from "next/navigation";
import { updateTag } from "next/cache";
import { requireAdmin } from "@/lib/auth";
import { POSTS_TAG, slugify } from "@/lib/posts";
import { COMMENTS_TAG } from "@/lib/comments";
import { sendPostToSubscribers } from "@/lib/email";
import { shareOnBluesky } from "@/lib/bluesky";
import type { Post } from "@/lib/types";

export type SaveState = { ok?: boolean; messages: string[] };

export async function savePost(_prev: SaveState, formData: FormData): Promise<SaveState> {
  const { supabase } = await requireAdmin();

  const id = (formData.get("id") as string) || null;
  const title = String(formData.get("title") ?? "").trim();
  const slug = slugify(String(formData.get("slug") ?? "") || title);
  const intent = formData.get("intent"); // "draft" | "publish" | "unpublish"
  const sendEmail = formData.get("send_email") === "on";
  const shareBluesky = formData.get("share_bluesky") === "on";
  const accroche = String(formData.get("accroche") ?? "");

  if (!title || !slug) return { messages: ["A title is required."] };

  const fields: Partial<Post> = {
    title,
    slug,
    excerpt: String(formData.get("excerpt") ?? "").trim(),
    content: String(formData.get("content") ?? ""),
    cover_url: String(formData.get("cover_url") ?? "").trim() || null,
    updated_at: new Date().toISOString(),
  };
  if (intent === "publish") fields.published = true;
  if (intent === "unpublish") fields.published = false;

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

  const messages = [post.published ? "Post published." : "Draft saved."];

  if (post.published && sendEmail && !post.emailed_at) {
    try {
      const n = await sendPostToSubscribers(post);
      await supabase.from("posts").update({ emailed_at: new Date().toISOString() }).eq("id", post.id);
      messages.push(`Emailed ${n} subscriber(s).`);
    } catch (e) {
      console.error("email failed", e);
      messages.push(`Email sending failed: ${(e as Error).message}`);
    }
  }

  if (post.published && shareBluesky && !post.bluesky_posted_at) {
    try {
      await shareOnBluesky(post, accroche);
      await supabase.from("posts").update({ bluesky_posted_at: new Date().toISOString() }).eq("id", post.id);
      messages.push("Shared on Bluesky.");
    } catch (e) {
      console.error("bluesky failed", e);
      messages.push(`Bluesky sharing failed: ${(e as Error).message}`);
    }
  }

  updateTag(POSTS_TAG);

  // Redirect so the result message survives the form being remounted with fresh data.
  redirect(`/admin/${post.id}?msg=${encodeURIComponent(messages.join(" "))}`);
}

export async function deletePost(formData: FormData) {
  const { supabase } = await requireAdmin();
  await supabase.from("posts").delete().eq("id", String(formData.get("id")));
  updateTag(POSTS_TAG);
  redirect("/admin");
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
