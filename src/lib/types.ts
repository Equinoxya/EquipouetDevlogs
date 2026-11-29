export type Post = {
  id: string;
  slug: string;
  title: string;
  excerpt: string;
  content: string;
  cover_url: string | null;
  published: boolean;
  published_at: string | null;
  emailed_at: string | null;
  bluesky_posted_at: string | null;
  created_at: string;
  updated_at: string;
};
