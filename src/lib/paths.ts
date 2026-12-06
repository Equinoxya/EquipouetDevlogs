import type { PostKind, PostLevel, PostMood } from "@/lib/types";

// Section of the site where a post lives.
export const sectionPath = (kind: PostKind | undefined) => (kind === "guide" ? "/guides" : "/devlog");
export const postPath = (post: { kind?: PostKind; slug: string }) => `${sectionPath(post.kind)}/${post.slug}`;

export const LEVELS: Record<PostLevel, string> = {
  beginner: "Beginner",
  intermediate: "Intermediate",
  advanced: "Advanced",
};

// Devlog mood: label and colour (used on the timeline and in post meta).
export const MOODS: Record<PostMood, { label: string; color: string }> = {
  building: { label: "In progress", color: "#e6c784" },
  shipped: { label: "Shipped", color: "#7fbf7a" },
  stuck: { label: "Stuck", color: "#e0675c" },
  inspired: { label: "Inspired", color: "#b48ae0" },
  reflecting: { label: "Reflecting", color: "#8fa9bd" },
};
