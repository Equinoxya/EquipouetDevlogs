export const APP_URL = "http://localhost:3100";
export const MAIL_PORT = 3199;

export function supabaseEnv() {
  const url = process.env.TEST_SUPABASE_URL ?? "http://localhost:54321";
  const publishableKey = process.env.TEST_SUPABASE_PUBLISHABLE_KEY;
  const secretKey = process.env.TEST_SUPABASE_SECRET_KEY;
  // The tests empty the beta tables: never run them against the real database.
  if (!["localhost", "127.0.0.1"].includes(new URL(url).hostname)) throw new Error("TEST_SUPABASE_URL must be a local Supabase.");
  if (!publishableKey || !secretKey) throw new Error("TEST_SUPABASE_PUBLISHABLE_KEY and TEST_SUPABASE_SECRET_KEY are missing.");
  return { url, publishableKey, secretKey };
}
