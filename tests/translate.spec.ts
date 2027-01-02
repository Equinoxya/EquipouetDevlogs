import { randomUUID } from "node:crypto";
import { readFile } from "node:fs/promises";
import { expect, test, type Page } from "@playwright/test";
import { supabaseEnv } from "./env";
import { accept, ADMIN, addAccount, addTester, adminPage, agreed, askLink, db, publicClient, setup } from "./helpers";

// The numbers are the acceptance criteria of specs/espace-traducteurs.md.
// Number 19 is the beta suite itself (beta.spec.ts).

const { url } = supabaseEnv();
const { box, mailTo, signInLink, inviteLink, signIn } = setup();
const xml = (text: string) => Buffer.from(`<?xml version="1.0" encoding="utf-8"?>\n<contentList><content contentuid="h1" version="1">${text}</content></contentList>`);
const ENGLISH = xml("You came back.");

// Helpers

async function addLanguage(name = "French", status = "not_started") {
  const { data } = await db.from("languages").insert({ name, status }).select("id").single().throwOnError();
  return data.id as string;
}
async function addTranslator(languageId: string, email = "wyll@example.com", pseudo = "Wyll", id?: string) {
  const userId = id ?? (await addAccount(email));
  await db.from("translators").insert({ user_id: userId, email, pseudo, language_id: languageId, ...agreed("translate") }).throwOnError();
  return { id: userId, email, pseudo };
}
async function store(kind: "source" | "translation", content: Buffer) {
  const path = `${kind}/${randomUUID()}.xml`;
  const { data } = await db.storage.from("translations").createSignedUploadUrl(path);
  const { error } = await db.storage.from("translations").uploadToSignedUrl(path, data!.token, new File([new Uint8Array(content)], "file.xml", { type: "text/xml" }));
  expect(error).toBeNull();
  return path;
}
async function addSource(number = "0.9", notes = "First **texts**") {
  const { data } = await db.from("source_versions").insert({ number, notes, file_path: await store("source", ENGLISH) }).select("id").single().throwOnError();
  return data.id as string;
}
async function addFile(languageId: string, versionId: string, translatorId: string, text = "Tu es revenu.") {
  const id = randomUUID();
  await db.from("translation_files").insert({ id, language_id: languageId, source_version_id: versionId, translator_id: translatorId, file_path: await store("translation", xml(text)) }).throwOnError();
  return id;
}
async function download(page: Page, click: () => Promise<void>) {
  const [file] = await Promise.all([page.waitForEvent("download"), click()]);
  return { name: file.suggestedFilename(), content: await readFile(await file.path(), "utf8") };
}
const files = async () => (await db.from("translation_files").select("*").throwOnError()).data!;
const xmlFile = (buffer: Buffer, name = "french.xml", mimeType = "application/xml") => ({ name, mimeType, buffer });

// Invitation and sign-in

test("1. an invited translator gets the email and signs in without a password", async ({ browser, page }) => {
  const admin = await adminPage(browser, "/equipouet/translations");
  await admin.getByLabel("Email").fill("Wyll@Example.com");
  await admin.getByLabel("Nickname").fill("Wyll");
  await admin.getByLabel("Language", { exact: true }).fill("French");
  await admin.getByRole("button", { name: "Invite" }).click();
  await expect(admin.getByRole("status")).toHaveText("Wyll is invited.");
  expect((await mailTo("wyll@example.com")).html).toContain("French");

  // The button of the invitation signs in directly.
  await page.goto(await inviteLink("wyll@example.com", "translate"));
  await page.getByRole("button", { name: "Sign in" }).click();
  await accept(page, "translate");
  await expect(page.getByText("Nothing to translate yet.")).toBeVisible();
  await page.getByRole("button", { name: "Sign out" }).click();
  await page.waitForURL("**/login");
  await page.goto("/translate");
  await expect(page).toHaveURL(/\/login$/);
});

test("2. a language has one active translator, whatever the order of the requests", async ({ browser }) => {
  const french = await addLanguage();
  const wyll = await addTranslator(french);
  const admin = await adminPage(browser, "/equipouet/translations");
  const invite = async (email: string, pseudo: string, language: string, message: string) => {
    await admin.getByLabel("Email").fill(email);
    await admin.getByLabel("Nickname").fill(pseudo);
    await admin.getByLabel("Language", { exact: true }).fill(language);
    await admin.getByRole("button", { name: "Invite", exact: true }).click();
    await expect(admin.getByRole("status").first()).toContainText(message);
  };
  await invite("gale@example.com", "Gale", "FRENCH", "already has a translator");
  await invite("wyll@example.com", "Other", "German", "already invited");
  await invite("gale@example.com", "WYLL", "German", "already taken");

  // Two requests at the same time: the database refuses the second one.
  const gale = await addAccount("gale@example.com");
  const { error } = await db.from("translators").insert({ user_id: gale, email: "gale@example.com", pseudo: "Gale", language_id: french });
  expect(error?.message).toContain("translators_active_language_idx");

  // A removed translator can't come back once the language is given to someone else.
  const card = admin.getByRole("article").filter({ hasText: wyll.email });
  await card.getByRole("button", { name: "Remove access" }).click();
  await expect(card.getByText("No access")).toBeVisible();
  await invite("gale@example.com", "Gale", "french", "Gale is invited.");
  await card.getByRole("button", { name: "Restore access" }).click();
  await expect(card.getByRole("status")).toHaveText("French now has another translator.");
  expect((await db.from("languages").select("name")).data).toEqual([{ name: "French" }]);
});

test("a tester invited to translate lands in the translator space", async ({ browser, page }) => {
  const tester = await addTester();
  const admin = await adminPage(browser, "/equipouet/translations");
  await admin.getByLabel("Email").fill(tester.email);
  await admin.getByLabel("Nickname").fill(tester.pseudo);
  await admin.getByLabel("Language", { exact: true }).fill("French");
  await admin.getByRole("button", { name: "Invite" }).click();
  await page.goto(await inviteLink(tester.email, "translate"));
  await page.getByRole("button", { name: "Sign in" }).click();
  await accept(page, "translate");
});

test("a failed invitation can be sent again", async ({ browser }) => {
  const admin = await adminPage(browser, "/equipouet/translations");
  box.current.failing = true;
  await admin.getByLabel("Email").fill("wyll@example.com");
  await admin.getByLabel("Nickname").fill("Wyll");
  await admin.getByLabel("Language", { exact: true }).fill("French");
  await admin.getByRole("button", { name: "Invite" }).click();
  await expect(admin.getByRole("status")).toContainText("the email couldn't be sent");
  box.current.failing = false;
  await admin.getByRole("button", { name: "Resend invitation" }).click();
  await mailTo("wyll@example.com");
});

test("5. old sign-in links still work", async ({ page }) => {
  const tester = await addTester();
  await page.goto("/beta/login");
  await expect(page).toHaveURL(/:3100\/login$/);
  await askLink(page, tester.email);
  const old = (await signInLink(tester.email)).replace("/login/confirm", "/beta/login/confirm");
  await page.goto(old);
  await page.getByRole("button", { name: "Sign in" }).click();
  await page.waitForURL("**/beta");
});

// Access

test("3. translators and testers only see their own space and language", async ({ page, browser }) => {
  const french = await addLanguage();
  const german = await addLanguage("German");
  const wyll = await addTranslator(french);
  const gale = await addTranslator(german, "gale@example.com", "Gale");
  const version = await addSource();
  const mine = await addFile(french, version, wyll.id);
  const other = await addFile(german, version, gale.id);

  await signIn(page, wyll.email, "/translate");
  await expect(page.getByRole("heading", { name: "French" })).toBeVisible();
  const content = await page.content();
  for (const hidden of ["German", "Gale", other]) expect(content).not.toContain(hidden);
  expect((await page.request.get(`/translate/files/translation/${mine}`)).status()).toBe(200);
  expect((await page.request.get(`/translate/files/translation/${other}`)).status()).toBe(404);
  await page.goto("/beta");
  await expect(page).toHaveURL(/\/login$/);

  const tester = await addTester();
  const testerPage = await (await browser.newContext()).newPage();
  await signIn(testerPage, tester.email);
  await testerPage.goto("/translate");
  await expect(testerPage).toHaveURL(/\/login$/);
  const res = await testerPage.request.get(`/translate/files/source/${version}`);
  expect(await res.text()).not.toContain("You came back.");
});

test("4 and 18. someone with both accesses switches space, and keeps one when the other is deleted", async ({ page, browser }) => {
  const tester = await addTester();
  await addTranslator(await addLanguage(), tester.email, "Astarion", tester.id);
  await signIn(page, tester.email);
  await page.getByRole("link", { name: "Translate" }).click();
  await expect(page.getByText("Nothing to translate yet.")).toBeVisible();
  await page.getByRole("link", { name: "Beta", exact: true }).click();
  await expect(page.getByText("Nothing to test yet.")).toBeVisible();
  // One sign-in email per minute, for both spaces together.
  const other = await (await browser.newContext()).newPage();
  await askLink(other, tester.email);

  const admin = await adminPage(browser, "/equipouet/beta/testers");
  admin.on("dialog", (d) => d.accept());
  await admin.getByRole("button", { name: "Delete" }).click();
  await expect(admin.getByText(tester.email)).toHaveCount(0);
  expect(box.current.mails.filter((m) => m.to === tester.email)).toHaveLength(1);
  await page.goto("/translate");
  await expect(page.getByText("Nothing to translate yet.")).toBeVisible();
  await expect(page.getByRole("link", { name: "Beta", exact: true })).toHaveCount(0);

  // The other way round.
  await db.from("testers").insert({ user_id: tester.id, email: tester.email, pseudo: "Astarion", ...agreed("beta") }).throwOnError();
  await admin.goto("/equipouet/translations");
  await admin.getByRole("button", { name: "Delete" }).click();
  await expect(admin.getByText(tester.email)).toHaveCount(0);
  await page.goto("/beta");
  await expect(page.getByText("Nothing to test yet.")).toBeVisible();
});

test("6. nothing leaks without signing in", async ({ request }) => {
  const french = await addLanguage();
  const wyll = await addTranslator(french);
  const version = await addSource();
  const file = await addFile(french, version, wyll.id);
  for (const path of ["/translate", `/translate/files/source/${version}`, `/translate/files/translation/${file}`]) {
    const res = await request.get(path, { maxRedirects: 0 });
    expect(res.status()).toBe(307);
    expect(res.headers().location).toMatch(/\/login$/);
  }
  const res = await request.get(`/equipouet/files/translation/${file}`, { maxRedirects: 0 });
  expect(res.headers().location).toContain("/equipouet/login");
});

test("7. removing access works on the next page and the next action", async ({ page }) => {
  const french = await addLanguage();
  const wyll = await addTranslator(french);
  const version = await addSource();
  await signIn(page, wyll.email, "/translate");
  await expect(page.getByLabel("Status")).toBeVisible();
  await db.from("translators").update({ active: false }).eq("user_id", wyll.id).throwOnError();

  await page.getByLabel("XML file").setInputFiles(xmlFile(xml("Tu es revenu.")));
  await page.getByRole("button", { name: "Send the file" }).click();
  await page.waitForURL("**/login");
  expect(await files()).toEqual([]);
  const res = await page.request.get(`/translate/files/source/${version}`);
  expect(await res.text()).not.toContain("You came back.");
  await page.goto("/translate");
  await expect(page).toHaveURL(/\/login$/);
});

test("8. a translator can't open the admin or run its actions", async ({ page, browser }) => {
  const french = await addLanguage();
  const wyll = await addTranslator(french);
  const file = await addFile(french, await addSource(), wyll.id);
  await signIn(page, wyll.email, "/translate");
  await page.goto("/equipouet/translations");
  await expect(page).toHaveURL(/\/equipouet\/login/);
  const res = await page.request.get(`/equipouet/files/translation/${file}`, { maxRedirects: 0 });
  expect(res.headers().location).toContain("/equipouet/login");

  const admin = await adminPage(browser, "/equipouet/translations");
  const [sent] = await Promise.all([
    admin.waitForRequest((r) => r.method() === "POST" && !!r.headers()["next-action"]),
    admin.getByRole("button", { name: "Remove access" }).click(),
  ]);
  await expect(admin.getByText("No access")).toBeVisible();
  const active = async () => (await db.from("translators").select("active").single()).data?.active;
  await db.from("translators").update({ active: true }).eq("user_id", wyll.id).throwOnError();
  const headers = sent.headers();
  const replay = (as: Page) =>
    as.request.post(sent.url(), {
      headers: { "next-action": headers["next-action"], "content-type": headers["content-type"], accept: "text/x-component" },
      data: sent.postDataBuffer()!,
      maxRedirects: 0,
    });
  await replay(page);
  expect(await active()).toBe(true);
  await replay(admin);
  expect(await active()).toBe(false);
});

test("9. the public key reads nothing, even with a translator's session", async ({ request }) => {
  const wyll = await addTranslator(await addLanguage());
  await addSource();
  const { data: link } = await db.auth.admin.generateLink({ type: "magiclink", email: wyll.email });
  const signedIn = publicClient();
  await signedIn.auth.verifyOtp({ type: "email", token_hash: link.properties!.hashed_token });
  for (const client of [publicClient(), signedIn]) {
    for (const table of ["languages", "translators", "source_versions", "translation_files"]) {
      expect((await client.from(table).select("*")).error?.code, table).toBe("42501");
    }
  }
  const { data } = await db.from("source_versions").select("file_path").single();
  expect((await request.get(`${url}/storage/v1/object/public/translations/${data!.file_path}`)).ok()).toBe(false);
});

// Files

test("10, 11, 13 and 14. download, send, keep the history and share the status", async ({ page, browser }) => {
  const french = await addLanguage();
  const wyll = await addTranslator(french);
  await addSource("0.8");
  await addSource("0.9");
  await signIn(page, wyll.email, "/translate");
  await expect(page.locator(".prose strong")).toHaveText("texts");
  const english = await download(page, () => page.getByRole("link", { name: "Download the English texts" }).click());
  expect(english.content).toContain("You came back.");
  expect(english.name).toMatch(/^gortash-romance-english-.*\.xml$/);

  const send = async (text: string, version?: string) => {
    if (version) await page.getByLabel("Based on the English version").selectOption({ label: version });
    await page.getByLabel("XML file").setInputFiles(xmlFile(xml(text)));
    await page.getByRole("button", { name: "Send the file" }).click();
  };
  await send("Premier envoi", "0.8");
  const rows = page.getByRole("listitem");
  await expect(rows).toHaveCount(1);
  await expect(rows.first()).toContainText("English 0.8 · Wyll");
  await expect(page.getByText("The English texts have changed")).toBeVisible();
  const alert = await mailTo("owner@example.com");
  expect(alert.subject).toBe("New French translation file");
  expect(alert.html).toContain(`/equipouet/translations#language-${french}`);

  // A failed alert doesn't lose the file.
  box.current.failing = true;
  box.current.attempts = 0;
  await send("Second envoi", "0.9");
  await expect(rows).toHaveCount(2);
  await expect.poll(() => box.current.attempts).toBeGreaterThan(0);
  await expect(page.getByText("The English texts have changed")).toHaveCount(0);
  expect((await download(page, () => rows.nth(0).getByRole("link").click())).content).toContain("Second envoi");
  expect((await download(page, () => rows.nth(1).getByRole("link").click())).content).toContain("Premier envoi");

  await page.getByLabel("Status").selectOption("in_progress");
  await page.getByRole("button", { name: "Save" }).click();
  await expect.poll(async () => (await db.from("languages").select("status").single()).data?.status).toBe("in_progress");
  const admin = await adminPage(browser, "/equipouet/translations");
  const card = admin.locator(`#language-${french}`);
  await expect(card).toContainText("In progress");
  await expect(card).toContainText("English 0.9");
  await card.getByText("Files (2)").click();
  expect((await download(admin, () => card.getByRole("link").first().click())).content).toContain("Second envoi");
});

test("12. a broken, empty, heavy or interrupted file saves nothing", async ({ page }) => {
  const wyll = await addTranslator(await addLanguage());
  await addSource();
  await signIn(page, wyll.email, "/translate");
  const message = page.locator("form").filter({ has: page.getByLabel("XML file") }).getByRole("status");
  const refused = async (buffer: Buffer, text: string) => {
    await page.getByLabel("XML file").setInputFiles(xmlFile(buffer));
    await page.getByRole("button", { name: "Send the file" }).click();
    await expect(message).toContainText(text);
  };
  await refused(Buffer.from("<contentList><content>oops</contentList>"), "isn't readable XML");
  await refused(Buffer.alloc(0), "empty");
  await refused(Buffer.alloc(10 * 1024 * 1024 + 1, " "), "too large");
  await page.route("**/storage/v1/**", (route) => route.abort());
  await refused(xml("Tu es revenu."), "couldn't be uploaded");
  expect(await files()).toEqual([]);

  // Nothing is lost: the same file goes through once the connection is back.
  await page.unroute("**/storage/v1/**");
  await page.getByRole("button", { name: "Send the file" }).dblclick();
  await expect(message).toContainText("Your file is saved");
  expect(await files()).toHaveLength(1);
});

test("sending again after a lost answer saves one file", async ({ page }) => {
  const wyll = await addTranslator(await addLanguage());
  await addSource();
  await signIn(page, wyll.email, "/translate");
  await page.getByLabel("XML file").setInputFiles(xmlFile(xml("Tu es revenu.")));
  // The first request asks for the upload, the second one saves the file: its answer is lost.
  let posts = 0;
  await page.route("**/translate", async (route) => {
    if (route.request().method() !== "POST" || ++posts !== 2) return route.continue();
    await route.fetch();
    await route.abort();
  });
  const send = page.getByRole("button", { name: "Send the file" });
  await send.click();
  await expect(page.getByText("Something went wrong")).toBeVisible();
  await send.click();
  await expect(page.getByText("Your file is saved")).toBeVisible();
  expect(await files()).toHaveLength(1);
});

test("15. a new English version reopens finished languages and warns the translator", async ({ page, browser }) => {
  const french = await addLanguage("French", "done");
  const german = await addLanguage("German");
  const wyll = await addTranslator(french);
  const version = await addSource("0.9");
  await db.from("languages").update({ status: "done" }).eq("id", french).throwOnError();
  await addFile(french, version, wyll.id);

  const admin = await adminPage(browser, "/equipouet/translations");
  await admin.getByText("Publish a version").click();
  const form = admin.locator("details").filter({ hasText: "Publish a version" });
  const publish = async (number: string, message: string) => {
    await form.getByLabel("Number").fill(number);
    await form.getByLabel("What changed").fill("New ending");
    await form.getByLabel("XML file").setInputFiles(xmlFile(xml("New line."), "english.xml", ""));
    await form.getByRole("button", { name: "Send the file" }).click();
    await expect(form.getByRole("status")).toContainText(message);
  };
  await publish("0.9", "already exists");
  await publish("1.0", "Version 1.0 is published.");
  await expect(admin.locator(`#language-${french}`)).toContainText("Outdated (0.9)");
  await expect(admin.locator(`#language-${french}`)).toContainText("In progress");
  await expect(admin.locator(`#language-${german}`)).toContainText("Not started");

  await signIn(page, wyll.email, "/translate");
  await expect(page.getByText("The English texts have changed")).toContainText("the current one is 1.0");
  await expect(page.getByText("New ending")).toBeVisible();
  await expect(page.getByLabel("Status")).toHaveValue("in_progress");
});

test("16 and 17. a deleted translator is erased, and the next one finds the files", async ({ page, browser }) => {
  const french = await addLanguage("French");
  const wyll = await addTranslator(french);
  const version = await addSource();
  await db.from("languages").update({ status: "in_progress" }).eq("id", french).throwOnError();
  await addFile(french, version, wyll.id);

  const admin = await adminPage(browser, "/equipouet/translations");
  admin.on("dialog", (d) => d.accept());
  await admin.getByRole("button", { name: "Delete" }).click();
  await expect(admin.getByText(wyll.email)).toHaveCount(0);
  await expect(admin.locator(`#language-${french}`)).toContainText("No translator");
  expect((await db.auth.admin.getUserById(wyll.id)).data.user).toBeNull();
  expect((await db.from("translators").select("*")).data).toEqual([]);

  const gale = await addTranslator(french, "gale@example.com", "Gale");
  await signIn(page, gale.email, "/translate");
  await expect(page.getByRole("listitem")).toContainText("Former translator");
  await expect(page.getByLabel("Status")).toHaveValue("in_progress");
  expect((await download(page, () => page.getByRole("listitem").getByRole("link").click())).content).toContain("Tu es revenu.");
});

test("deleting a translator who is the admin keeps the admin account", async ({ browser }) => {
  const { data } = await db.auth.admin.listUsers();
  await addTranslator(await addLanguage(), ADMIN.email, "Equi", data.users[0].id);
  const admin = await adminPage(browser, "/equipouet/translations");
  admin.on("dialog", (d) => d.accept());
  await admin.getByRole("button", { name: "Delete" }).click();
  await expect(admin.getByText(ADMIN.email)).toHaveCount(0);
  await admin.goto("/equipouet");
  await expect(admin.getByRole("heading", { name: "Posts" })).toBeVisible();
});
