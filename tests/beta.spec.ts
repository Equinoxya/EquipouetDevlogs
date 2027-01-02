import { randomUUID } from "node:crypto";
import { expect, test, type Page } from "@playwright/test";
import { supabaseEnv } from "./env";
import { accept, ADMIN, addTester, adminPage, db, publicClient, setup, signIn } from "./helpers";

// The numbers are the acceptance criteria of specs/espace-beta.md.
// Numbers 1 to 4 (invitation and sign-in) are in accounts.spec.ts.

const { url } = supabaseEnv();
const { box, mailTo } = setup();
const DRIVE = "https://drive.google.com/drive/folders/test";
const PNG = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==", "base64");

// Helpers

async function addVersion(number = "0.9", notes = "First **beta**") {
  const { data } = await db.from("beta_versions").insert({ number, notes, drive_url: DRIVE }).select("id").single().throwOnError();
  return data.id as string;
}
async function fillBug(page: Page, title = "He vanishes") {
  await page.getByLabel("Title").fill(title);
  await page.getByLabel("Severity").selectOption("major");
  await page.getByLabel("What happened?").fill("Gortash disappears after the dance.");
}
const bugs = async () => (await db.from("beta_bugs").select("*").throwOnError()).data!;

// Access

test("5. nothing leaks without signing in", async ({ request }) => {
  await addVersion();
  for (const path of ["/beta", "/beta/bugs", "/beta/bugs/new"]) {
    const res = await request.get(path, { maxRedirects: 0 });
    expect(res.status()).toBe(307);
    expect(res.headers().location).toContain("/login");
    expect(await res.text()).not.toContain("drive.google.com");
  }
});

test("6. removing access works on the next page and the next action", async ({ page, browser }) => {
  const tester = await addTester();
  await addVersion();
  await signIn(page, tester.email);
  await page.goto("/beta/bugs/new");
  await fillBug(page);

  const admin = await adminPage(browser, "/equipouet/beta/testers");
  await admin.getByRole("button", { name: "Remove access" }).click();
  await expect(admin.getByText("Remove astarion@example.com from the Google Drive folder too.")).toBeVisible();

  await page.getByRole("button", { name: "Send the bug" }).click();
  await page.waitForURL("**/login");
  expect(await bugs()).toEqual([]);
  expect(await (await page.request.get("/beta")).text()).not.toContain("drive.google.com");
  await page.goto("/beta");
  await expect(page).toHaveURL(/\/login$/);
});

test("7. a tester can't open the admin or run its actions", async ({ page, browser }) => {
  const tester = await addTester();
  await signIn(page, tester.email);
  for (const path of ["/equipouet", "/equipouet/beta", "/equipouet/beta/testers", "/equipouet/beta/bugs"]) {
    await page.goto(path);
    await expect(page).toHaveURL(/\/beta$/);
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
  const signedIn = publicClient();
  await signedIn.auth.verifyOtp({ type: "email", token_hash: link.properties!.hashed_token });
  for (const client of [publicClient(), signedIn]) {
    for (const table of ["testers", "beta_versions", "beta_bugs"]) {
      const { data, error } = await client.from(table).select("*");
      expect(error?.code, table).toBe("42501");
      expect(data).toBeNull();
    }
  }
  expect((await request.get(`${url}/storage/v1/object/public/beta/any.png`)).ok()).toBe(false);
});

// Testing

test("9 and 11. the current version, then a new one", async ({ page, browser }) => {
  const tester = await addTester();
  await addVersion();
  await signIn(page, tester.email);
  await expect(page.getByRole("heading", { name: "0.9" })).toBeVisible();
  await expect(page.locator(".prose strong")).toHaveText("beta");
  await expect(page.getByRole("link", { name: "Download on Google Drive" })).toHaveAttribute("href", DRIVE);

  const admin = await adminPage(browser, "/equipouet/beta");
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
  await page.goto("/beta/bugs/new");
  await expect(page.getByLabel("Version").locator("option:checked")).toHaveText("1.0");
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
  await expect(card).toContainText("Astarion · version 0.9");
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
  box.current.failing = true;
  box.current.attempts = 0;
  await page.goto("/beta/bugs/new");
  await fillBug(page);
  await page.getByRole("button", { name: "Send the bug" }).click();
  await page.waitForURL("**/beta/bugs");
  await expect(page.getByRole("article")).toContainText("He vanishes");
  await expect.poll(() => box.current.attempts).toBeGreaterThan(0);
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
  await db.from("beta_bugs").insert({ id: randomUUID(), tester_id: tester.id, version_id: version, title: "Kept", description: "x", severity: "minor" }).throwOnError();
  await signIn(page, tester.email);

  const admin = await adminPage(browser, "/equipouet/beta/testers");
  admin.on("dialog", (d) => d.accept());
  await admin.getByRole("button", { name: "Delete" }).click();
  await expect(admin.getByText(tester.email)).toHaveCount(0);
  expect((await db.auth.admin.getUserById(tester.id)).data.user).toBeNull();
  expect((await db.from("testers").select("*")).data).toEqual([]);
  await admin.goto("/equipouet/beta/bugs");
  await expect(admin.getByRole("article")).toContainText("Former tester");

  await page.goto("/beta");
  await expect(page).toHaveURL(/\/login$/);
});

test("the admin can be a tester too, and deleting that tester keeps the admin account", async ({ browser }) => {
  const { data } = await db.auth.admin.listUsers();
  await db.from("testers").insert({ user_id: data.users[0].id, email: ADMIN.email, pseudo: "Equi" }).throwOnError();
  const admin = await adminPage(browser, "/equipouet/beta/testers");
  await admin.goto("/beta");
  await accept(admin, "beta");
  await expect(admin.getByText("Nothing to test yet.")).toBeVisible();

  await admin.goto("/equipouet/beta/testers");
  admin.on("dialog", (d) => d.accept());
  await admin.getByRole("button", { name: "Delete" }).click();
  await expect(admin.getByRole("article")).toHaveCount(0);
  await admin.goto("/equipouet");
  await expect(admin.getByRole("heading", { name: "Posts" })).toBeVisible();
});
