import { randomUUID } from "node:crypto";
import { expect, test, type Page } from "@playwright/test";
import { AGREEMENTS } from "../src/lib/agreements";
import { accept, addAccount, addTester, adminPage, agreed, db, setup } from "./helpers";

// The numbers are the acceptance criteria of specs/accord-confidentialite.md.
// Number 10 is the two other suites (beta.spec.ts and translate.spec.ts).

const { signIn } = setup();
const DRIVE = "https://drive.google.com/drive/folders/test";
const NONE = {};
const SPACES = [
  { space: "beta", table: "testers", name: "the beta space", empty: "Nothing to test yet.", add: () => addTester(undefined, undefined, NONE) },
  { space: "translate", table: "translators", name: "the translator space", empty: "Nothing to translate yet.", add: () => addTranslator() },
] as const;

// Helpers

async function addTranslator(agreement: object = NONE, email = "wyll@example.com", id?: string) {
  const { data } = await db.from("languages").insert({ name: "French" }).select("id").single().throwOnError();
  const userId = id ?? (await addAccount(email));
  await db.from("translators").insert({ user_id: userId, email, pseudo: "Wyll", language_id: data.id, ...agreement }).throwOnError();
  return { id: userId, email };
}
async function addVersion() {
  await db.from("beta_versions").insert({ number: "0.9", drive_url: DRIVE }).throwOnError();
}
// Signs in someone who still has to accept: they land on the agreement.
async function signInPending(page: Page, email: string, space: "beta" | "translate") {
  await signIn(page, email, `/${space}/agreement` as "/beta");
}
const saved = async (table: string) =>
  (await db.from(table).select("agreement_version, agreed_at").single().throwOnError()).data as { agreement_version: number | null; agreed_at: string | null };
const submit = (page: Page) => page.getByRole("button", { name: "Accept and continue" }).click();

for (const { space, table, name, empty, add } of SPACES) {
  test(`1, 2 and 3. ${space}: blocked with a message, then open once accepted`, async ({ page }) => {
    const { email } = await add();
    await signInPending(page, email, space);
    await expect(page.getByText(`You must accept this agreement to access ${name}.`)).toBeVisible();
    await expect(page.getByRole("heading", { name: AGREEMENTS[space].title })).toBeVisible();
    await expect(page.locator(".prose li")).toHaveCount(6);

    await submit(page);
    await expect(page.getByRole("status")).toHaveText("You must tick the box to access this space.");
    expect((await saved(table)).agreement_version).toBeNull();
    await page.goto(`/${space}`);

    await accept(page, space);
    await expect(page.getByText(empty)).toBeVisible();
    const { agreement_version, agreed_at } = await saved(table);
    expect(agreement_version).toBe(AGREEMENTS[space].version);
    expect(Math.abs(Date.now() - Date.parse(agreed_at!))).toBeLessThan(60_000);
    await page.goto(`/${space}/agreement`);
    await page.waitForURL(`**/${space}`);
  });

  test(`5. ${space}: a new version of the text asks again on the next page`, async ({ page }) => {
    const { email, id } = await add();
    await db.from(table).update(agreed(space)).eq("user_id", id).throwOnError();
    await signIn(page, email, `/${space}`);
    await expect(page.getByText(empty)).toBeVisible();
    await db.from(table).update({ agreement_version: AGREEMENTS[space].version - 1 }).eq("user_id", id).throwOnError();
    await page.goto(`/${space}`);
    await accept(page, space);
    await expect(page.getByText(empty)).toBeVisible();
  });
}

test("4. without the agreement, testers reach nothing but signing out", async ({ page }) => {
  const tester = await addTester(undefined, undefined, NONE);
  await addVersion();
  await signInPending(page, tester.email, "beta");
  for (const path of ["/beta", "/beta/bugs", "/beta/bugs/new"]) {
    expect(await (await page.request.get(path)).text()).not.toContain("drive.google.com");
    await page.goto(path);
    await page.waitForURL("**/beta/agreement");
  }

  // An action of a page that was already open.
  await db.from("testers").update(agreed("beta")).eq("user_id", tester.id).throwOnError();
  await page.goto("/beta/bugs/new");
  await page.getByLabel("Title").fill("He vanishes");
  await page.getByLabel("Severity").selectOption("major");
  await page.getByLabel("What happened?").fill("Gortash disappears.");
  await db.from("testers").update({ agreement_version: null }).eq("user_id", tester.id).throwOnError();
  await page.getByRole("button", { name: "Send the bug" }).click();
  await page.waitForURL("**/beta/agreement");
  expect((await db.from("beta_bugs").select("id").throwOnError()).data).toEqual([]);

  await page.getByRole("button", { name: "Sign out" }).click();
  await page.waitForURL("**/login");
});

test("4. without the agreement, translators reach nothing but signing out", async ({ page }) => {
  const translator = await addTranslator(agreed("translate"));
  const { data: version } = await db.from("source_versions").insert({ number: "0.9", file_path: `source/${randomUUID()}.xml` }).select("id").single().throwOnError();
  await signIn(page, translator.email, "/translate");
  await page.getByLabel("Status").selectOption("done");
  await db.from("translators").update({ agreement_version: null }).eq("user_id", translator.id).throwOnError();
  await page.getByRole("button", { name: "Save" }).click();
  await page.waitForURL("**/translate/agreement");
  expect((await db.from("languages").select("status").single()).data?.status).toBe("not_started");

  const res = await page.request.get(`/translate/files/source/${version!.id}`, { maxRedirects: 0 });
  expect(res.status()).toBe(307);
  expect(res.headers().location).toMatch(/\/translate\/agreement$/);

  await page.getByRole("button", { name: "Sign out" }).click();
  await page.waitForURL("**/login");
});

test("6. an outdated text can't be accepted", async ({ page }) => {
  const tester = await addTester(undefined, undefined, NONE);
  await signInPending(page, tester.email, "beta");
  await page.locator("input[name=version]").evaluate((i: HTMLInputElement) => (i.value = "0"));
  await page.getByLabel("I have read these rules").check();
  await submit(page);
  await expect(page.getByRole("status")).toContainText("The agreement has changed.");
  expect((await saved("testers")).agreement_version).toBeNull();
  await page.reload();
  await accept(page, "beta");
});

test("7. someone with both accesses accepts both agreements", async ({ page }) => {
  const tester = await addTester(undefined, undefined, NONE);
  await addTranslator(NONE, tester.email, tester.id);
  await signInPending(page, tester.email, "beta");
  await accept(page, "beta");
  expect((await saved("translators")).agreement_version).toBeNull();
  await page.getByRole("link", { name: "Translate" }).click();
  await accept(page, "translate");
  await expect(page.getByText("Nothing to translate yet.")).toBeVisible();
});

test("8. the admin sees who accepted", async ({ browser }) => {
  await addTester();
  await addTester("gale@example.com", "Gale", NONE);
  await addTester("old@example.com", "Old", { ...agreed("beta"), agreement_version: 0 });
  await addTranslator();
  const admin = await adminPage(browser, "/equipouet/beta/testers");
  const card = (text: string) => admin.getByRole("article").filter({ hasText: text });
  await expect(card("Astarion")).toContainText(/Agreement accepted · .*\d{4}/);
  await expect(card("Gale")).toContainText("Agreement not accepted");
  await expect(card("old@example.com")).toContainText("Agreement not accepted");
  await admin.goto("/equipouet/translations");
  await expect(card("Wyll").last()).toContainText("Agreement not accepted");
});

test("9. the privacy page mentions the agreement", async ({ page }) => {
  await page.goto("/privacy");
  await expect(page.getByText("the version of the confidentiality agreement you accepted")).toHaveCount(2);
});

test("removed or signed-out people never reach the agreement", async ({ page }) => {
  await page.goto("/beta/agreement");
  await expect(page).toHaveURL(/\/login$/);
  const tester = await addTester(undefined, undefined, NONE);
  await signInPending(page, tester.email, "beta");
  await db.from("testers").update({ active: false }).eq("user_id", tester.id).throwOnError();
  await page.getByLabel("I have read these rules").check();
  await submit(page);
  await page.waitForURL("**/login");
  expect((await saved("testers")).agreement_version).toBeNull();
});
