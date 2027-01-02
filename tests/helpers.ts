import { expect, test, type Browser, type Page } from "@playwright/test";
import { createClient } from "@supabase/supabase-js";
import { supabaseEnv } from "./env";
import { startMailbox } from "./mailbox";

const { url, publishableKey, secretKey } = supabaseEnv();
export const db = createClient(url, secretKey, { auth: { persistSession: false } });
export const publicClient = () => createClient(url, publishableKey, { auth: { persistSession: false } });
export const ADMIN = { email: "admin@example.com", password: "test-password-1" };
const NEUTRAL = "If this address is invited, a sign-in link is on its way. Check your inbox.";

// In deletion order, with one required column each.
const TABLES = [
  ["beta_bugs", "id"],
  ["beta_results", "scene_id"],
  ["beta_versions", "id"],
  ["beta_scenes", "id"],
  ["testers", "user_id"],
  ["translation_files", "id"],
  ["source_versions", "id"],
  ["translators", "user_id"],
  ["languages", "id"],
];

// Empty tables, one admin account and a fake mailbox for each test.
export function setup() {
  const box = { current: undefined as unknown as ReturnType<typeof startMailbox> };
  test.beforeAll(() => {
    box.current = startMailbox();
  });
  test.afterAll(() => box.current.close());
  test.beforeEach(async () => {
    Object.assign(box.current, { attempts: 0, failing: false });
    box.current.mails.length = 0;
    for (const [table, key] of TABLES) await db.from(table).delete().not(key, "is", null).throwOnError();
    const { data } = await db.auth.admin.listUsers();
    for (const u of data.users) await db.auth.admin.deleteUser(u.id);
    await db.auth.admin.createUser({ ...ADMIN, email_confirm: true, app_metadata: { role: "admin" } });
  });

  async function mailTo(email: string, containing = "") {
    const find = () => box.current.mails.findLast((m) => m.to === email && m.html.includes(containing));
    await expect.poll(() => !!find()).toBe(true);
    return find()!;
  }
  async function signInLink(email: string) {
    const { html } = await mailTo(email, "Your sign-in link");
    return html.match(/href="([^"]*\/login\/confirm[^"]*)"/)![1];
  }
  // Link of the last invitation (the sign-in email has no "space").
  async function inviteLink(email: string, space: "beta" | "translate") {
    const { html } = await mailTo(email, `space=${space}`);
    return html.match(/href="([^"]*\/login\/confirm[^"]*)"/)![1].replaceAll("&amp;", "&");
  }
  async function signIn(page: Page, email: string, space: "/beta" | "/translate" = "/beta") {
    await askLink(page, email);
    await page.goto(await signInLink(email));
    await page.getByRole("button", { name: "Sign in" }).click();
    await page.waitForURL(`**${space}`);
  }
  return { box, mailTo, signInLink, inviteLink, signIn };
}

export async function askLink(page: Page, email: string) {
  await page.goto("/login");
  await page.getByLabel("Email").fill(email);
  await page.getByRole("button", { name: "Send me a link" }).click();
  await expect(page.getByRole("status")).toHaveText(NEUTRAL);
}

export async function adminPage(browser: Browser, path: string) {
  const page = await (await browser.newContext()).newPage();
  await page.goto("/equipouet/login");
  await page.getByPlaceholder("Email").fill(ADMIN.email);
  await page.getByPlaceholder("Password").fill(ADMIN.password);
  await page.getByRole("button", { name: "Sign in" }).click();
  await page.waitForURL("**/equipouet");
  await page.goto(path);
  return page;
}

export async function addAccount(email: string) {
  const { data } = await db.auth.admin.createUser({ email, email_confirm: true });
  return data.user!.id;
}

export async function addTester(email = "astarion@example.com", pseudo = "Astarion") {
  const id = await addAccount(email);
  await db.from("testers").insert({ user_id: id, email, pseudo }).throwOnError();
  return { id, email, pseudo };
}
