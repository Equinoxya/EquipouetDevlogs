// Choices and rules of the account forms, shared by the server and the browser.
export const NETWORKS = ["Discord", "Bluesky", "Instagram", "TikTok"];

// Languages of Baldur's Gate 3, without English.
export const LANGUAGES = [
  "Brazilian Portuguese",
  "Chinese (Simplified)",
  "Chinese (Traditional)",
  "French",
  "German",
  "Italian",
  "Japanese",
  "Korean",
  "Polish",
  "Russian",
  "Spanish (Latin America)",
  "Spanish (Spain)",
  "Turkish",
  "Ukrainian",
];

export const OTHER = "other";
const PASSWORD_MIN = 12;
// Shown as a checklist while typing, and checked again by the server.
export const PASSWORD_RULES: { label: string; test: (password: string) => boolean }[] = [
  { label: `${PASSWORD_MIN} characters`, test: (p) => p.length >= PASSWORD_MIN },
  { label: "An uppercase letter", test: (p) => /\p{Lu}/u.test(p) },
  { label: "A lowercase letter", test: (p) => /\p{Ll}/u.test(p) },
  { label: "A number", test: (p) => /\d/.test(p) },
  { label: "A special character (! ? - _ …)", test: (p) => /[^\p{L}\p{N}\s]/u.test(p) },
];
// bcrypt ignores everything after 72 bytes.
const PASSWORD_MAX_BYTES = 72;

// Returns what is wrong with a new password, if anything.
export function passwordProblem(password: string, confirmation: string, forbidden: string[] = []): string | null {
  if (new TextEncoder().encode(password).length > PASSWORD_MAX_BYTES) return `The password is too long (${PASSWORD_MAX_BYTES} characters max, fewer with accents or emojis).`;
  if (forbidden.some((text) => text.toLowerCase() === password.toLowerCase())) return "The password can't be your email or your nickname.";
  const missing = PASSWORD_RULES.filter((rule) => !rule.test(password)).map((rule) => rule.label.toLowerCase());
  if (missing.length) return `The password still needs: ${missing.join(", ")}.`;
  if (password !== confirmation) return "The two passwords are different.";
  return null;
}
