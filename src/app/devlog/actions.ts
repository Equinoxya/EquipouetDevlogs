"use server";

import { updateTag } from "next/cache";
import { createAdminClient } from "@/lib/supabase/admin";
import { COMMENTS_TAG } from "@/lib/comments";
import { countLikes, likesTag } from "@/lib/likes";

export type CommentState = { ok?: boolean; message?: string };

// FormData values can be File objects: only keep strings.
const field = (formData: FormData, key: string) => {
  const v = formData.get(key);
  return typeof v === "string" ? v : "";
};

const MIN_FILL_MS = 3000; // bots submit instantly
const MAX_PER_HOUR = 30; // global flood guard

export async function addComment(_prev: CommentState, formData: FormData): Promise<CommentState> {
  const done = { ok: true, message: "Thanks! Your comment is published." };

  // Honeypot and timing: silently accept, store nothing.
  if (formData.get("website")) return done;
  const startedAt = Number(field(formData, "t"));
  if (!startedAt || Date.now() - startedAt < MIN_FILL_MS) return done;

  const postId = field(formData, "post_id");
  const name = field(formData, "name").trim();
  const body = field(formData, "body").trim();

  if (!name || name.length > 40) return { message: "Please enter a name (40 characters max)." };
  if (!body || body.length > 2000) return { message: "Please write a comment (2000 characters max)." };
  if ((body.match(/https?:\/\//gi) ?? []).length > 2) return { message: "Too many links in your comment." };

  const admin = createAdminClient();

  const { data: post } = await admin.from("posts").select("id").eq("id", postId).eq("published", true).maybeSingle();
  if (!post) return { message: "This post can't receive comments." };

  const since = new Date(Date.now() - 60 * 60 * 1000).toISOString();
  const { count } = await admin
    .from("comments")
    .select("id", { count: "exact", head: true })
    .gte("created_at", since);
  if ((count ?? 0) >= MAX_PER_HOUR) {
    return { message: "Comments are paused for a moment. Please try again later." };
  }

  const { error } = await admin.from("comments").insert({ post_id: postId, author_name: name, body, approved: true });
  if (error) return { message: "Something went wrong, please try again later." };
  updateTag(COMMENTS_TAG);
  return done;
}

const UUID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;
const MAX_LIKES_PER_HOUR = 500; // global flood guard

// likeId is a random id kept by the browser for this post only: it is what allows removing the like.
// Returns the new count, or null if the like could not be saved.
export async function setLike(postId: string, likeId: string, liked: boolean): Promise<number | null> {
  // Server actions are public endpoints: never trust the argument types.
  if (typeof postId !== "string" || typeof likeId !== "string" || !UUID.test(postId) || !UUID.test(likeId)) return null;

  const admin = createAdminClient();
  if (liked) {
    const { data: post } = await admin.from("posts").select("id").eq("id", postId).eq("published", true).maybeSingle();
    if (!post) return null;

    const since = new Date(Date.now() - 60 * 60 * 1000).toISOString();
    const { count } = await admin.from("likes").select("id", { count: "exact", head: true }).gte("created_at", since);
    if ((count ?? 0) >= MAX_LIKES_PER_HOUR) return null;

    const { error } = await admin.from("likes").upsert({ id: likeId, post_id: postId }, { ignoreDuplicates: true });
    if (error) return null;
  } else {
    const { error } = await admin.from("likes").delete().eq("id", likeId).eq("post_id", postId);
    if (error) return null;
  }

  updateTag(likesTag(postId));
  return countLikes(postId);
}
