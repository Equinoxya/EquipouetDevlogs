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
export const PASSWORD_MIN = 12;
// bcrypt ignores everything after 72 bytes.
const PASSWORD_MAX_BYTES = 72;

// Returns what is wrong with a new password, if anything.
export function passwordProblem(password: string, confirmation: string, forbidden: string[] = []): string | null {
  if (password.length < PASSWORD_MIN) return `The password is too short (${PASSWORD_MIN} characters min).`;
  if (new TextEncoder().encode(password).length > PASSWORD_MAX_BYTES) return `The password is too long (${PASSWORD_MAX_BYTES} characters max, fewer with accents or emojis).`;
  if (forbidden.some((text) => text.toLowerCase() === password.toLowerCase())) return "The password can't be your email or your nickname.";
  if (password !== confirmation) return "The two passwords are different.";
  return null;
}
