import { defineConfig } from "@playwright/test";
import { APP_URL, MAIL_PORT, supabaseEnv } from "./tests/env";

const supabase = supabaseEnv();

// Functional tests, run against a local Supabase (see README).
export default defineConfig({
  testDir: "tests",
  workers: 1,
  timeout: 30_000,
  use: { baseURL: APP_URL },
  webServer: {
    command: "npm run build && npm start -- -p 3100",
    url: `${APP_URL}/beta/login`,
    timeout: 180_000,
    env: {
      NEXT_PUBLIC_SUPABASE_URL: supabase.url,
      NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: supabase.publishableKey,
      SUPABASE_SECRET_KEY: supabase.secretKey,
      NEXT_PUBLIC_SITE_URL: APP_URL,
      // Emails go to the fake mailbox of tests/mailbox.ts, never to Resend.
      RESEND_BASE_URL: `http://localhost:${MAIL_PORT}`,
      RESEND_API_KEY: "re_test",
      ADMIN_EMAIL: "owner@example.com",
    },
  },
});
