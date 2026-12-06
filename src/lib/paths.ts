import type { PostKind, PostLevel } from "@/lib/types";

// Section of the site where a post lives.
export const sectionPath = (kind: PostKind | undefined) => (kind === "guide" ? "/guides" : "/devlog");
export const postPath = (post: { kind?: PostKind; slug: string }) => `${sectionPath(post.kind)}/${post.slug}`;

export const LEVELS: Record<PostLevel, string> = {
  beginner: "Beginner",
  intermediate: "Intermediate",
  advanced: "Advanced",
};
