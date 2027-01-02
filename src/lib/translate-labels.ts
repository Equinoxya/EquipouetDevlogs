// Labels and limits of the translator space, shared by the server and the browser.
export type LanguageStatus = "not_started" | "in_progress" | "done";

export const LANGUAGE_STATUSES: Record<LanguageStatus, string> = {
  not_started: "Not started",
  in_progress: "In progress",
  done: "Done",
};
export const isLanguageStatus = (v: string): v is LanguageStatus => Object.hasOwn(LANGUAGE_STATUSES, v);

// The "translations" bucket enforces the same limits (see supabase/schema.sql).
export const TRANSLATIONS_BUCKET = "translations";
export const XML_TYPE = "text/xml";
export const XML_MAX_BYTES = 10 * 1024 * 1024;
