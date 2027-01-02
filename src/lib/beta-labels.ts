// Labels and limits of the beta space, shared by the server and the browser.
export type Severity = "blocking" | "major" | "minor";
export type BugStatus = "new" | "in_progress" | "fixed" | "rejected";
export type SceneResult = "ok" | "bug";

export const SEVERITIES: Record<Severity, string> = { blocking: "Blocking", major: "Major", minor: "Minor" };
export const BUG_STATUSES: Record<BugStatus, string> = {
  new: "New",
  in_progress: "In progress",
  fixed: "Fixed",
  rejected: "Rejected",
};

export const isSeverity = (v: string): v is Severity => Object.hasOwn(SEVERITIES, v);
export const isBugStatus = (v: string): v is BugStatus => Object.hasOwn(BUG_STATUSES, v);

// The "beta" bucket enforces the same limits (see supabase/schema.sql).
export const SCREENSHOT_BUCKET = "beta";
export const SCREENSHOT_MAX_BYTES = 5 * 1024 * 1024;
export const SCREENSHOT_TYPES: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
};

export type FormState = { ok?: boolean; message?: string };
