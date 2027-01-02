import { randomUUID } from "node:crypto";
import { expect, test, type Browser, type Page } from "@playwright/test";
import { createClient } from "@supabase/supabase-js";
import { supabaseEnv } from "./env";
import { startMailbox } from "./mailbox";

// The numbers are the acceptance criteria of specs/espace-beta.md.

const { url, publishableKey, secretKey } = supabaseEnv();
const db = createClient(url, secretKey, { auth: { persistSession: false } });
const ADMIN = { email: "admin@example.com", password: "test-password-1" };
const DRIVE = "https://drive.google.com/drive/folders/test";
const NEUTRAL = "If this address is invited, a sign-in link is on its way. Check your inbox.";
const PNG = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==", "base64");

let mailbox: ReturnType<typeof startMailbox>;

test.beforeAll(() => {
  mailbox = startMailbox();
});
test.afterAll(() => mailbox.close());

test.beforeEach(async () => {
  mailbox.mails.length = 0;
  mailbox.attempts = 0;
  mailbox.failing = false;
  for (const [table, key] of [["beta_bugs", "id"], ["beta_results", "scene_id"], ["beta_versions", "id"], ["beta_scenes", "id"], ["testers", "user_id"]]) {
    const { error } = await db.from(table).delete().not(key, "is", null);
    expect(error).toBeNull();
  }
  const { data } = await db.auth.admin.listUsers();
  for (const u of data.users) await db.auth.admin.deleteUser(u.id);
  await db.auth.admin.createUser({ ...ADMIN, email_confirm: true, app_metadata: { role: "admin" } });
});

// Helpers

async function addTester(email = "astarion@example.com", pseudo = "Astarion") {
  const { data } = await db.auth.admin.createUser({ email, email_confirm: true });
  await db.from("testers").insert({ user_id: data.user!.id, email, pseudo }).throwOnError();
  return { id: data.user!.id, email, pseudo };
}
async function addVersion(number = "0.9", notes = "First **beta**") {
  const { data } = await db.from("beta_versions").insert({ number, notes, drive_url: DRIVE }).select("id").single().throwOnError();
  return data.id as string;
}
async function addScene(title = "The ball", position = 1) {
  const { data } = await db.from("beta_scenes").insert({ title, position, instructions: "Dance with him." }).select("id").single().throwOnError();
  return data.id as string;
}
async function askLink(page: Page, email: string) {
  await page.goto("/beta/login");
  await page.getByLabel("Email").fill(email);
  await page.getByRole("button", { name: "Send me a link" }).click();
  await expect(page.getByRole("status")).toHaveText(NEUTRAL);
}
async function mailTo(email: string, containing = "") {
  const find = () => mailbox.mails.findLast((m) => m.to === email && m.html.includes(containing));
  await expect.poll(() => !!find()).toBe(true);
  return find()!;
}
async function signInLink(email: string) {
  const { html } = await mailTo(email, "/beta/login/confirm");
  return html.match(/href="([^"]*\/beta\/login\/confirm[^"]*)"/)![1];
}

async function signIn(page: Page, email: string) {
  await askLink(page, email);
  await page.goto(await signInLink(email));
  await page.getByRole("button", { name: "Sign in" }).click();
  await page.waitForURL("**/beta");
}
async function adminPage(browser: Browser, path: string) {
  const page = await (await browser.newContext()).newPage();
  await page.goto("/equipouet/login");
  await page.getByPlaceholder("Email").fill(ADMIN.email);
  await page.getByPlaceholder("Password").fill(ADMIN.password);
  await page.getByRole("button", { name: "Sign in" }).click();
  await page.waitForURL("**/equipouet");
  await page.goto(path);
  return page;
}
async function fillBug(page: Page, title = "He vanishes") {
  await page.getByLabel("Title").fill(title);
  await page.getByLabel("Severity").selectOption("major");
  await page.getByLabel("What happened?").fill("Gortash disappears after the dance.");
}
const bugs = async () => (await db.from("beta_bugs").select("*").throwOnError()).data!;

// Invitation and sign-in

test("1. an invited tester gets the email and signs in without a password", async ({ browser, page }) => {
  const admin = await adminPage(browser, "/equipouet/beta/testers");
  await admin.getByLabel("Email").fill("Karlach@Example.com");
  await admin.getByLabel("Nickname").fill("Karlach");
  await admin.getByRole("button", { name: "Invite" }).click();
  await expect(admin.getByRole("status")).toContainText("Karlach is invited");

  const invite = await mailTo("karlach@example.com");
  expect(invite.html).toContain("/beta/login");
  await signIn(page, "karlach@example.com");
  await expect(page.getByText("Nothing to test yet.")).toBeVisible();

  await page.getByRole("button", { name: "Sign out" }).click();
  await page.waitForURL("**/beta/login");
  await page.goto("/beta");
  await expect(page).toHaveURL(/\/beta\/login$/);
});

test("2 and 4. the link is used by the button only, and only once", async ({ page, request }) => {
  const tester = await addTester();
  await askLink(page, tester.email);
  const link = await signInLink(tester.email);
  await request.get(link);
  await page.goto(link);
  await page.goto(link);
  await page.getByRole("button", { name: "Sign in" }).click();
  await page.waitForURL("**/beta");

  await page.context().clearCookies();
  await page.goto(link);
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page.getByRole("status")).toHaveText("This link has expired or has already been used.");
  await expect(page.getByRole("link", { name: "Get a new link" })).toBeVisible();
  await page.goto("/beta");
  await expect(page).toHaveURL(/\/beta\/login$/);
});

test("3. unknown, removed and invited addresses get the same answer", async ({ page }) => {
  const removed = await addTester("removed@example.com", "Removed");
  await db.from("testers").update({ active: false }).eq("user_id", removed.id).throwOnError();
  const tester = await addTester();
  await askLink(page, "unknown@example.com");
  await askLink(page, removed.email);
  await askLink(page, tester.email); // askLink checks the message
  await mailTo(tester.email);
  // Asking again within a minute sends nothing more.
  await askLink(page, tester.email);
  const other = await addTester("gale@example.com", "Gale");
  await askLink(page, other.email);
  await mailTo(other.email);
  expect(mailbox.mails.map((m) => m.to)).toEqual([tester.email, other.email]);
});

test("a sign-in email that fails keeps the same answer and can be asked again right away", async ({ page }) => {
  const tester = await addTester();
  mailbox.failing = true;
  await askLink(page, tester.email);
  await expect.poll(async () => mailbox.attempts > 0 && (await db.from("testers").select("login_sent_at").single()).data?.login_sent_at).toBeNull();
  mailbox.failing = false;
  await askLink(page, tester.email);
  await mailTo(tester.email);
});

test("the admin sees duplicates and failed invitations", async ({ browser }) => {
  await addTester();
  const admin = await adminPage(browser, "/equipouet/beta/testers");
  const invite = async (email: string, pseudo: string, message: string) => {
    await admin.getByLabel("Email").fill(email);
    await admin.getByLabel("Nickname").fill(pseudo);
    await admin.getByRole("button", { name: "Invite", exact: true }).click();
    await expect(admin.getByRole("status")).toContainText(message);
  };
  await invite("astarion@example.com", "Other", "already invited");
  await invite("gale@example.com", "ASTARION", "already taken");
  mailbox.failing = true;
  await invite("gale@example.com", "Gale", "the email couldn't be sent");
  await expect(admin.getByRole("article").filter({ hasText: "gale@example.com" })).toBeVisible();
  mailbox.failing = false;
  await admin.getByRole("article").filter({ hasText: "gale@example.com" }).getByRole("button", { name: "Resend invitation" }).click();
  await mailTo("gale@example.com");
});

// Access

test("5. nothing leaks without signing in", async ({ request }) => {
  await addVersion();
  for (const path of ["/beta", "/beta/bugs", "/beta/bugs/new"]) {
    const res = await request.get(path, { maxRedirects: 0 });
    expect(res.status()).toBe(307);
    expect(res.headers().location).toContain("/beta/login");
    expect(await res.text()).not.toContain("drive.google.com");
  }
});

test("6. removing access works on the next page and the next action", async ({ page, browser }) => {
  const tester = await addTester();
  await addVersion();
  await addScene();
  await signIn(page, tester.email);

  const admin = await adminPage(browser, "/equipouet/beta/testers");
  await admin.getByRole("button", { name: "Remove access" }).click();
  await expect(admin.getByText("Remove astarion@example.com from the Google Drive folder too.")).toBeVisible();

  await page.getByRole("button", { name: "The ball: OK" }).click();
  await page.waitForURL("**/beta/login");
  expect((await db.from("beta_results").select("*")).data).toEqual([]);
  expect(await (await page.request.get("/beta")).text()).not.toContain("drive.google.com");
  await page.goto("/beta");
  await expect(page).toHaveURL(/\/beta\/login$/);
});

test("7. a tester can't open the admin or run its actions", async ({ page, browser }) => {
  const tester = await addTester();
  await signIn(page, tester.email);
  for (const path of ["/equipouet", "/equipouet/beta", "/equipouet/beta/testers", "/equipouet/beta/bugs"]) {
    await page.goto(path);
    await expect(page).toHaveURL(/\/equipouet\/login/);
  }
  // Replays a real admin request with the tester's cookies.
  const admin = await adminPage(browser, "/equipouet/beta/testers");
  const [sent] = await Promise.all([
    admin.waitForRequest((r) => r.method() === "POST" && !!r.headers()["next-action"]),
    admin.getByRole("button", { name: "Remove access" }).click(),
  ]);
  await expect(admin.getByText("No access")).toBeVisible();
  await db.from("testers").update({ active: true }).eq("user_id", tester.id).throwOnError();
  const headers = sent.headers();
  const replay = (as: Page) =>
    as.request.post(sent.url(), {
      headers: { "next-action": headers["next-action"], "content-type": headers["content-type"], accept: "text/x-component" },
      data: sent.postDataBuffer()!,
      maxRedirects: 0,
    });
  await replay(page);
  expect((await db.from("testers").select("active").single()).data).toEqual({ active: true });
  // The same request does work for the admin.
  await replay(admin);
  expect((await db.from("testers").select("active").single()).data).toEqual({ active: false });
});

test("8. the public key reads nothing, even with a tester's session", async ({ page, request }) => {
  const tester = await addTester();
  await addVersion();
  await signIn(page, tester.email);
  const { data: link } = await db.auth.admin.generateLink({ type: "magiclink", email: tester.email });
  const signedIn = createClient(url, publishableKey, { auth: { persistSession: false } });
  await signedIn.auth.verifyOtp({ type: "email", token_hash: link.properties!.hashed_token });
  for (const client of [createClient(url, publishableKey, { auth: { persistSession: false } }), signedIn]) {
    for (const table of ["testers", "beta_versions", "beta_scenes", "beta_results", "beta_bugs", "beta_scene_counts"]) {
      const { data, error } = await client.from(table).select("*");
      expect(error?.code, table).toBe("42501");
      expect(data).toBeNull();
    }
  }
  expect((await request.get(`${url}/storage/v1/object/public/beta/any.png`)).ok()).toBe(false);
});

// Testing

test("9, 10 and 11. version, scene results and new version", async ({ page, browser }) => {
  const tester = await addTester();
  const first = await addVersion();
  await addScene("The ball", 1);
  await addScene("The office", 2);
  await signIn(page, tester.email);
  await expect(page.getByRole("heading", { name: "0.9" })).toBeVisible();
  await expect(page.locator(".prose strong")).toHaveText("beta");
  await expect(page.getByRole("link", { name: "Download on Google Drive" })).toHaveAttribute("href", DRIVE);

  const ball = page.getByRole("listitem").filter({ hasText: "The ball" });
  await ball.getByRole("button", { name: "OK" }).click();
  await expect(ball.locator(".tag")).toHaveText("OK");
  const admin = await adminPage(browser, "/equipouet/beta");
  const adminBall = admin.getByRole("article").filter({ hasText: "The ball" });
  await expect(adminBall).toContainText("1 OK");

  await ball.getByRole("button", { name: "Bug" }).click();
  await page.waitForURL("**/beta/bugs/new?scene=*");
  await expect(page.getByLabel("Scene").locator("option:checked")).toHaveText("The ball");
  await admin.reload();
  await expect(adminBall).toContainText("0 OK");
  await expect(adminBall).toContainText("1 bug");

  await admin.getByText("Publish a version").click();
  const form = admin.locator("details").filter({ hasText: "Publish a version" });
  await form.getByLabel("Number").fill("1.0");
  await form.getByLabel("Google Drive link").fill("https://example.com/mod.zip");
  await form.getByRole("button", { name: "Publish" }).click();
  await expect(form.getByRole("status")).toContainText("must start with https://drive.google.com/");
  await form.getByLabel("Google Drive link").fill(DRIVE);
  await form.getByRole("button", { name: "Publish" }).click();
  await expect(form.getByRole("status")).toContainText("1.0 is published");

  await page.goto("/beta");
  await expect(page.getByRole("heading", { name: "1.0" })).toBeVisible();
  await expect(ball.locator(".tag")).toHaveText("To test");
  const { data } = await db.from("beta_results").select("result").eq("version_id", first);
  expect(data).toEqual([{ result: "bug" }]);
});

test("the admin adds, orders, edits and archives scenes; bugs of an archived scene stay", async ({ page, browser }) => {
  const tester = await addTester();
  const version = await addVersion();
  const scene = await addScene("The ball", 1);
  await db.from("beta_bugs").insert({ id: randomUUID(), tester_id: tester.id, scene_id: scene, version_id: version, title: "Old bug", description: "x", severity: "minor" }).throwOnError();

  const admin = await adminPage(browser, "/equipouet/beta");
  await admin.getByText("Add a scene").click();
  const form = admin.locator("details").filter({ hasText: "Add a scene" });
  await form.getByLabel("Title").fill("The office");
  await form.getByRole("button", { name: "Add" }).click();
  await expect(form.getByRole("status")).toHaveText("Scene added.");
  await admin.getByRole("button", { name: "Move The office up" }).click();
  await expect(admin.getByRole("article").first()).toContainText("The office");
  await admin.getByRole("article").filter({ hasText: "The ball" }).getByRole("button", { name: "Archive" }).click();
  await expect(admin.getByRole("heading", { name: "Archived scenes" })).toBeVisible();

  await signIn(page, tester.email);
  await expect(page.getByRole("listitem")).toHaveCount(1);
  await page.goto("/beta/bugs");
  await expect(page.getByRole("article")).toContainText("The ball");
});

// Bugs

test("12, 13 and 15. a bug reaches the testers and the admin, who answers", async ({ page, browser }) => {
  const tester = await addTester();
  const other = await addTester("gale@example.com", "Gale");
  await addVersion();
  await signIn(page, tester.email);
  await page.goto("/beta/bugs/new");
  await fillBug(page, "<b>He vanishes</b>");
  await page.getByLabel("Screenshot").setInputFiles({ name: "bug.png", mimeType: "image/png", buffer: PNG });
  await page.getByRole("button", { name: "Send the bug" }).click();
  await page.waitForURL("**/beta/bugs");

  const alert = await mailTo("owner@example.com");
  const [bug] = await bugs();
  expect(alert.subject).toBe("[Major] <b>He vanishes</b>");
  expect(alert.html).toContain(`/equipouet/beta/bugs#bug-${bug.id}`);
  expect(alert.html).not.toContain("<b>He vanishes");

  const gale = await (await browser.newContext()).newPage();
  await signIn(gale, other.email);
  await gale.goto("/beta/bugs");
  const card = gale.getByRole("article");
  await expect(card).toContainText("Astarion");
  await expect(card).toContainText("Other · version 0.9");
  await expect.poll(() => card.locator("img").evaluate((i: HTMLImageElement) => i.naturalWidth)).toBeGreaterThan(0);
  expect(await gale.content()).not.toContain(tester.email);

  const admin = await adminPage(browser, "/equipouet/beta/bugs");
  await admin.getByRole("combobox", { name: "Status" }).selectOption("fixed");
  await admin.getByLabel("Your reply").fill("Fixed in the next version.");
  await admin.getByRole("button", { name: "Save" }).click();
  await expect(admin.getByRole("status")).toHaveText("Saved.");
  await gale.reload();
  await expect(card).toContainText("Fixed in the next version.");
  await gale.getByRole("link", { name: "New", exact: true }).click();
  await expect(gale.getByText("No bugs here.")).toBeVisible();
  await gale.getByRole("link", { name: "Fixed", exact: true }).click();
  await expect(card).toHaveCount(1);

  admin.on("dialog", (d) => d.accept());
  await admin.getByRole("button", { name: "Delete" }).click();
  await expect(admin.getByText("No bugs here.")).toBeVisible();
  const { data: signed } = await db.storage.from("beta").createSignedUrls([bug.screenshot_path], 60);
  expect(signed?.[0].error).toBeTruthy();
});

test("13. a failed alert doesn't lose the bug", async ({ page }) => {
  const tester = await addTester();
  await addVersion();
  await signIn(page, tester.email);
  mailbox.failing = true;
  mailbox.attempts = 0;
  await page.goto("/beta/bugs/new");
  await fillBug(page);
  await page.getByRole("button", { name: "Send the bug" }).click();
  await page.waitForURL("**/beta/bugs");
  await expect(page.getByRole("article")).toContainText("He vanishes");
  await expect.poll(() => mailbox.attempts).toBeGreaterThan(0);
});

test("14. a refused or failed screenshot keeps the text", async ({ page }) => {
  const tester = await addTester();
  await addVersion();
  await signIn(page, tester.email);
  await page.goto("/beta/bugs/new");
  await fillBug(page);
  const send = page.getByRole("button", { name: "Send the bug" });
  const screenshot = page.getByLabel("Screenshot");
  const alert = page.locator("form").getByRole("alert");

  await screenshot.setInputFiles({ name: "bug.gif", mimeType: "image/gif", buffer: PNG });
  await send.click();
  await expect(alert).toContainText("JPEG, PNG or WebP");
  await screenshot.setInputFiles({ name: "bug.png", mimeType: "image/png", buffer: Buffer.alloc(5 * 1024 * 1024 + 1) });
  await send.click();
  await expect(alert).toContainText("too large");

  await page.route("**/storage/v1/**", (route) => route.abort());
  await screenshot.setInputFiles({ name: "bug.png", mimeType: "image/png", buffer: PNG });
  await send.click();
  await expect(alert).toContainText("couldn't be uploaded");
  await expect(page.getByLabel("Title")).toHaveValue("He vanishes");
  await expect(page.getByLabel("What happened?")).toHaveValue("Gortash disappears after the dance.");
  expect(await bugs()).toEqual([]);

  await page.getByRole("button", { name: "Send without screenshot" }).click();
  await page.waitForURL("**/beta/bugs");
  expect((await bugs()).map((b) => b.screenshot_path)).toEqual([null]);
});

test("sending a bug twice creates one bug, and the next form is empty", async ({ page }) => {
  const tester = await addTester();
  await addVersion();
  await signIn(page, tester.email);
  await page.goto("/beta/bugs/new");
  await fillBug(page);
  // The first answer is lost on the way back: the tester sends again.
  let lost = false;
  await page.route("**/beta/bugs/new", async (route) => {
    if (lost || route.request().method() !== "POST") return route.continue();
    lost = true;
    await route.fetch();
    await route.abort();
  });
  const send = page.getByRole("button", { name: "Send the bug" });
  await send.click();
  await expect(page.locator("form").getByRole("alert")).toContainText("couldn't be sent");
  await send.dblclick();
  await page.waitForURL("**/beta/bugs");
  expect(await bugs()).toHaveLength(1);

  await page.getByRole("link", { name: "Report a bug" }).click();
  await expect(page.getByLabel("Title")).toHaveValue("");
});

test("16. deleting a tester erases the account and keeps the bugs", async ({ page, browser }) => {
  const tester = await addTester();
  const version = await addVersion();
  const scene = await addScene();
  await db.from("beta_results").insert({ tester_id: tester.id, scene_id: scene, version_id: version, result: "ok" }).throwOnError();
  await db.from("beta_bugs").insert({ id: randomUUID(), tester_id: tester.id, version_id: version, title: "Kept", description: "x", severity: "minor" }).throwOnError();
  await signIn(page, tester.email);

  const admin = await adminPage(browser, "/equipouet/beta/testers");
  admin.on("dialog", (d) => d.accept());
  await admin.getByRole("button", { name: "Delete" }).click();
  await expect(admin.getByText(tester.email)).toHaveCount(0);
  expect((await db.auth.admin.getUserById(tester.id)).data.user).toBeNull();
  expect((await db.from("testers").select("*")).data).toEqual([]);
  expect((await db.from("beta_results").select("*")).data).toEqual([]);
  await admin.goto("/equipouet/beta/bugs");
  await expect(admin.getByRole("article")).toContainText("Former tester");

  await page.goto("/beta");
  await expect(page).toHaveURL(/\/beta\/login$/);
});

test("the admin can be a tester too, and deleting that tester keeps the admin account", async ({ browser }) => {
  const admin = await adminPage(browser, "/equipouet/beta/testers");
  await admin.getByLabel("Email").fill(ADMIN.email);
  await admin.getByLabel("Nickname").fill("Equi");
  await admin.getByRole("button", { name: "Invite" }).click();
  await expect(admin.getByRole("article")).toContainText("Equi");
  await admin.goto("/beta");
  await expect(admin.getByText("Nothing to test yet.")).toBeVisible();

  await admin.goto("/equipouet/beta/testers");
  admin.on("dialog", (d) => d.accept());
  await admin.getByRole("button", { name: "Delete" }).click();
  await expect(admin.getByRole("article")).toHaveCount(0);
  await admin.goto("/equipouet");
  await expect(admin.getByRole("heading", { name: "Posts" })).toBeVisible();
});
