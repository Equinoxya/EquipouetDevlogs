export type PostKind = "devlog" | "guide";
export type PostLevel = "beginner" | "intermediate" | "advanced";
export type PostMood = "building" | "shipped" | "stuck" | "inspired" | "reflecting";

export type Post = {
  id: string;
  kind: PostKind;
  level: PostLevel | null;
  mood: PostMood | null;
  slug: string;
  title: string;
  excerpt: string;
  content: string;
  cover_url: string | null;
  published: boolean;
  published_at: string | null;
  emailed_at: string | null;
  bluesky_posted_at: string | null;
  scheduled_at: string | null;
  schedule_email: boolean;
  schedule_bluesky: boolean;
  schedule_accroche: string | null;
  created_at: string;
  updated_at: string;
};
