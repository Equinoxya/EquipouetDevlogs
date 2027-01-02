import { expect, test, type Browser, type Page } from "@playwright/test";
import { supabaseEnv } from "./env";
import { accept, ADMIN, addAccount, addTester, adminPage, db, fillLogin, PASSWORD, publicClient, setup, signIn } from "./helpers";

// The numbers are the acceptance criteria of specs/comptes-invitation.md.
// Number 18 is the other suites.

const { url } = supabaseEnv();
const { box, mailTo, linkTo } = setup();
const INVALID = "This invitation is no longer valid. Ask Equipouet for a new one.";
const WRONG = "Wrong email or password.";
const PATHS = { beta: "/equipouet/beta/testers", translate: "/equipouet/translations" };
type Space = keyof typeof PATHS;

// Helpers

async function invite(browser: Browser, space: Space = "beta", note = "") {
  const admin = await adminPage(browser, PATHS[space]);
  await admin.getByLabel("Who is it for?").fill(note);
  await admin.getByRole("button", { name: "Create an invitation link" }).click();
  const link = await admin.getByLabel("Link", { exact: true }).inputValue();
  return { admin, link };
}
type Fields = { pseudo?: string; email?: string; password?: string; confirmation?: string; language?: string };
async function fillJoin(page: Page, { pseudo = "Karlach", email = "karlach@example.com", password = PASSWORD, confirmation = password, language }: Fields = {}) {
  await page.getByLabel("Network", { exact: true }).selectOption("Discord");
  await page.getByLabel("Nickname").fill(pseudo);
  if (language) await page.getByLabel("Language you will").selectOption(language);
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password", { exact: true }).fill(password);
  await page.getByLabel("Confirm password").fill(confirmation);
}
const create = (page: Page) => page.getByRole("button", { name: "Create my account" }).click();
const status = (page: Page) => page.getByRole("status");
const newPage = async (browser: Browser) => (await browser.newContext()).newPage();
const used = async () => (await db.from("invitations").select("used_at").single().throwOnError()).data!.used_at;
const accounts = async () => (await db.auth.admin.listUsers()).data.users.map((u) => u.email).filter((e) => e !== ADMIN.email);
async function confirm(page: Page, email: string) {
  await page.goto(await linkTo(email, "/login/confirm"));
  await page.getByRole("button", { name: "Confirm my address" }).click();
}

// Invitation and account

test("1, 2, 14 and 15. a tester creates an account from a copied link", async ({ browser, page }) => {
  const { admin, link } = await invite(browser, "beta", "Karlach, Discord");
  await expect(status(admin)).toContainText("Copy this link now");
  const pending = admin.getByRole("list", { name: "Pending invitations" });
  await expect(pending).toContainText("Karlach, Discord");
  await admin.reload();
  await expect(pending).toContainText("Karlach, Discord");
  const token = link.split("/join/")[1];
  expect(await admin.content()).not.toContain(token);
  expect(JSON.stringify((await db.from("invitations").select("*")).data)).not.toContain(token);

  await page.goto(link);
  await fillJoin(page, { email: "Karlach@Example.com" });
  await create(page);
  await page.waitForURL("**/join/sent");
  await admin.reload();
  await expect(pending).toHaveCount(0);
  const card = admin.getByRole("article").filter({ hasText: "karlach@example.com" });
  await expect(card).toContainText("Email not confirmed");
  await expect(card).toContainText("Discord");

  await confirm(page, "karlach@example.com");
  await accept(page, "beta");
  await expect(page.getByText("Nothing to test yet.")).toBeVisible();
  await admin.reload();
  await expect(card).not.toContainText("Email not confirmed");

  // The link of the email works only once.
  await page.getByRole("button", { name: "Sign out" }).click();
  await page.waitForURL("**/login");
  await confirm(page, "karlach@example.com");
  await expect(status(page)).toHaveText("This link has expired or has already been used.");
  await signIn(page, "karlach@example.com");
});

test("3. a translator creates an account, in a free language only", async ({ browser, page }) => {
  const { data } = await db.from("languages").insert({ name: "French" }).select("id").single().throwOnError();
  await db.from("translators").insert({ user_id: await addAccount("wyll@example.com"), email: "wyll@example.com", pseudo: "Wyll", language_id: data!.id }).throwOnError();
  const { link } = await invite(browser, "translate");
  await page.goto(link);
  const language = page.getByLabel("Language you will");
  await expect(language.locator("option", { hasText: "French" })).toHaveAttribute("disabled");
  await fillJoin(page);
  await language.selectOption("Other");
  await page.getByLabel("Which language?").fill("Breton");
  await create(page);
  await page.waitForURL("**/join/sent");
  await confirm(page, "karlach@example.com");
  await accept(page, "translate");
  await expect(page.getByText("Nothing to translate yet.")).toBeVisible();
  expect((await db.from("translators").select("languages(name)").eq("pseudo", "Karlach").single()).data).toEqual({ languages: { name: "Breton" } });
});

test("4. an expired, cancelled, used or unknown invitation allows nothing", async ({ browser, page, request }) => {
  const { admin, link } = await invite(browser);
  for (let i = 0; i < 3; i++) await request.get(link);
  await page.goto(link);
  await fillJoin(page);
  // Cancelled while the form is open.
  await admin.getByRole("button", { name: "Cancel" }).click();
  await expect(admin.getByRole("list", { name: "Pending invitations" })).toHaveCount(0);
  await create(page);
  await expect(status(page)).toHaveText(INVALID);
  await page.goto("/join/unknown");
  await expect(page.getByText(INVALID)).toBeVisible();

  for (const change of [{ expires_at: new Date(Date.now() - 1000).toISOString() }, { used_at: new Date().toISOString() }]) {
    const { link: other } = await invite(browser);
    await db.from("invitations").update(change).is("used_at", null).throwOnError();
    await page.goto(other);
    await expect(page.getByText(INVALID)).toBeVisible();
    await expect(page.getByRole("button", { name: "Create my account" })).toHaveCount(0);
  }
  expect(await accounts()).toEqual([]);
});

test("5. two people sending the same link at once create one account", async ({ browser }) => {
  const { link } = await invite(browser);
  const pages = [await newPage(browser), await newPage(browser)];
  for (const [i, page] of pages.entries()) {
    await page.goto(link);
    await fillJoin(page, { pseudo: `Twin ${i}`, email: `twin${i}@example.com` });
  }
  await Promise.all(pages.map(create));
  await expect.poll(async () => (await Promise.all(pages.map((p) => p.getByText(/Check your inbox|no longer valid/).count()))).every(Boolean)).toBe(true);
  expect((await db.from("testers").select("email")).data).toHaveLength(1);
  expect(await accounts()).toHaveLength(1);
});

test("6. each mistake has its message, keeps the form and the invitation", async ({ browser, page }) => {
  await addTester();
  const { link } = await invite(browser);
  await page.goto(link);
  const refused = async (fields: Fields, message: string) => {
    await fillJoin(page, fields);
    await create(page);
    await expect(status(page)).toContainText(message);
    await expect(page.getByLabel("Nickname")).toHaveValue(fields.pseudo ?? "Karlach");
    await expect(page.getByLabel("Network", { exact: true })).toHaveValue("Discord");
    await expect(page.getByLabel("Password", { exact: true })).toHaveValue("");
    expect(await used()).toBeNull();
  };
  await refused({ password: "short" }, "still needs: 12 characters, an uppercase letter, a number, a special character");
  await refused({ password: "é".repeat(40) }, "too long");
  await refused({ confirmation: "something else" }, "different");
  await refused({ password: "karlach@example.com" }, "can't be your email");
  await refused({ pseudo: "ASTARION" }, "nickname is already taken");
  await refused({ email: "astarion@example.com" }, "already has an account");
  expect(await accounts()).toEqual(["astarion@example.com"]);
  await fillJoin(page);
  await create(page);
  await page.waitForURL("**/join/sent");
});

test("6. the password rules are ticked while typing", async ({ browser, page }) => {
  const { link } = await invite(browser);
  await page.goto(link);
  const rules = page.getByRole("list", { name: "Password rules" }).getByRole("listitem");
  const done = rules.filter({ hasText: "(done)" });
  const password = page.getByLabel("Password", { exact: true });
  await expect(rules).toHaveCount(6);
  for (const [typed, count] of [["", 0], ["a", 1], ["aB", 2], ["aB3", 3], ["aB3!", 4], ["aB3!aB3!aB3!", 5], ["aB3", 3]] as const) {
    await password.fill(typed);
    await expect(done).toHaveCount(count);
  }
  await fillJoin(page);
  await expect(done).toHaveCount(6);
  await page.getByLabel("Confirm password").fill("different");
  await expect(done).toHaveCount(5);
  // The fields are emptied after a mistake, and so is the list.
  await create(page);
  await expect(status(page)).toHaveText("The two passwords are different.");
  await expect(done).toHaveCount(0);
});

test("6. a language taken in the meantime is refused", async ({ browser, page }) => {
  const { link } = await invite(browser, "translate");
  await page.goto(link);
  await fillJoin(page, { language: "French" });
  const { data } = await db.from("languages").insert({ name: "French" }).select("id").single().throwOnError();
  await db.from("translators").insert({ user_id: await addAccount("wyll@example.com"), email: "wyll@example.com", pseudo: "Wyll", language_id: data!.id }).throwOnError();
  await create(page);
  await expect(status(page)).toHaveText("French already has a translator.");
  expect(await used()).toBeNull();
  expect(await accounts()).toEqual(["wyll@example.com"]);
});

test("a sign-up that was cut short can start again", async ({ browser, page }) => {
  await db.auth.admin.createUser({ email: "karlach@example.com", password: "an older password", email_confirm: false });
  const { link } = await invite(browser);
  await page.goto(link);
  await fillJoin(page);
  await create(page);
  await page.waitForURL("**/join/sent");
  expect(await accounts()).toEqual(["karlach@example.com"]);
});

test("7. an unconfirmed address can't sign in, and gets a new link", async ({ browser, page }) => {
  const { link } = await invite(browser);
  box.current.failing = true;
  await page.goto(link);
  await fillJoin(page);
  await create(page);
  await page.waitForURL("**/join/sent");
  await expect.poll(async () => (await db.from("login_attempts").select("mail_sent_at").not("email_hash", "is", null)).data?.some((r) => r.mail_sent_at)).toBe(false);
  box.current.failing = false;

  await page.goto("/login");
  await fillLogin(page, "karlach@example.com", "not the password");
  await expect(status(page)).toHaveText(WRONG);
  expect(box.current.mails).toEqual([]);
  await fillLogin(page, "karlach@example.com");
  await expect(status(page)).toHaveText("Confirm your email address first: use the link in your inbox.");
  // One email per minute.
  await fillLogin(page, "karlach@example.com");
  await expect(page.getByLabel("Password")).toHaveValue("");
  await page.goto("/beta");
  await expect(page).toHaveURL(/\/login$/);
  await confirm(page, "karlach@example.com");
  await page.waitForURL("**/beta/agreement");
  expect(box.current.mails).toHaveLength(1);
  await page.getByRole("button", { name: "Sign out" }).click();
  await page.waitForURL("**/login");
  await signIn(page, "karlach@example.com", "/beta/agreement");
});

test("13. a signed-in tester adds the translator access", async ({ browser, page }) => {
  const tester = await addTester();
  await signIn(page, tester.email);
  const { link } = await invite(browser, "translate");
  await page.goto(link);
  await expect(page.getByLabel("Email")).toHaveCount(0);
  await expect(page.getByText(`You're already signed in as ${tester.email}`)).toBeVisible();
  await page.getByLabel("Network", { exact: true }).selectOption("Other");
  await page.getByLabel("Which network?").fill("Mastodon");
  await page.getByLabel("Nickname").fill("Astarion");
  await page.getByLabel("Language you will").selectOption("German");
  await page.getByRole("button", { name: "Add this access" }).click();
  await accept(page, "translate");
  expect((await db.from("translators").select("email, network").single()).data).toEqual({ email: tester.email, network: "Mastodon" });

  // Already in this space: the invitation stays valid.
  const again = await invite(browser, "beta");
  await page.goto(again.link);
  await page.getByLabel("Network", { exact: true }).selectOption("Discord");
  await page.getByLabel("Nickname").fill("Someone");
  await page.getByRole("button", { name: "Add this access" }).click();
  await expect(status(page)).toHaveText("This account already has access to this space.");
  await page.getByRole("button", { name: "Use another account" }).click();
  await expect(page.getByLabel("Email")).toBeVisible();
});

test("14. other members see neither the network nor the email", async ({ page, browser }) => {
  const tester = await addTester();
  await db.from("testers").update({ network: "Mastodon" }).eq("user_id", tester.id).throwOnError();
  const { data: version } = await db.from("beta_versions").insert({ number: "0.9", drive_url: "https://drive.google.com/x" }).select("id").single().throwOnError();
  await db.from("beta_bugs").insert({ id: crypto.randomUUID(), tester_id: tester.id, version_id: version!.id, title: "Bug", description: "x", severity: "minor" }).throwOnError();
  const gale = await addTester("gale@example.com", "Gale");
  await signIn(page, gale.email);
  await page.goto("/beta/bugs");
  await expect(page.getByRole("article")).toContainText("Astarion");
  for (const hidden of ["Mastodon", tester.email]) expect(await page.content()).not.toContain(hidden);
  const admin = await adminPage(browser, PATHS.beta);
  await expect(admin.getByRole("article").filter({ hasText: "Astarion" })).toContainText("Mastodon");
});

// Sign-in

test("8. everyone signs in on the same page and lands in the right place", async ({ page, browser }) => {
  const admin = await adminPage(browser, "/login");
  await admin.waitForURL("**/equipouet"); // already signed in
  await page.goto("/equipouet/login");
  await expect(page).toHaveURL(/:3100\/login$/);
  await page.goto("/equipouet");
  await expect(page).toHaveURL(/:3100\/login$/);

  const tester = await addTester();
  await signIn(page, tester.email, "/beta");
  await page.goto("/login");
  await page.waitForURL("**/beta");
});

test("9. unknown, wrong and removed give the same answer", async ({ page }) => {
  const tester = await addTester();
  const removed = await addTester("gale@example.com", "Gale");
  await db.from("testers").update({ active: false }).eq("user_id", removed.id).throwOnError();
  for (const [email, password] of [["nobody@example.com", PASSWORD], [tester.email, "wrong password"], [removed.email, PASSWORD]]) {
    await page.goto("/login");
    await fillLogin(page, email, password);
    await expect(status(page)).toHaveText(WRONG);
  }
  await page.goto("/beta");
  await expect(page).toHaveURL(/\/login$/);
});

test("10 and 11. ten failures block the address, a new password unblocks it", async ({ page, browser }) => {
  const tester = await addTester();
  const other = await newPage(browser);
  await signIn(other, tester.email);
  await page.goto("/login");
  for (let i = 0; i < 10; i++) {
    await fillLogin(page, tester.email, `wrong password ${i}`);
    await expect(page.getByLabel("Password")).toHaveValue("");
    await expect(status(page)).toHaveText(WRONG);
  }
  await fillLogin(page, tester.email);
  await expect(status(page)).toContainText("Too many attempts");
  const { data } = await db.from("login_attempts").select("blocked_until").single().throwOnError();
  const minutes = (Date.parse(data!.blocked_until) - Date.now()) / 60_000;
  expect(minutes).toBeGreaterThan(13);
  expect(minutes).toBeLessThan(16);

  await page.getByRole("link", { name: "Forgot your password?" }).click();
  await page.waitForURL("**/login/forgot");
  await page.getByRole("textbox", { name: "Email" }).fill(tester.email);
  await page.getByRole("button", { name: "Send me a link" }).click();
  await page.goto(await linkTo(tester.email, "/login/reset"));
  const choose = async (password: string, confirmation = password) => {
    await page.getByLabel("Password", { exact: true }).fill(password);
    await page.getByLabel("Confirm password").fill(confirmation);
    await page.getByRole("button", { name: "Save and sign in" }).click();
  };
  await choose("short");
  await expect(status(page)).toContainText("still needs: 12 characters");
  await choose("A-brand-new-password-1");
  await page.waitForURL("**/beta");

  // The other device is signed out once its short-lived token has to be renewed.
  const cookies = await other.context().cookies();
  const raw = cookies.filter((c) => c.name.includes("auth-token")).sort((a, b) => a.name.localeCompare(b.name)).map((c) => c.value).join("");
  const session = JSON.parse(Buffer.from(raw.replace(/^base64-/, ""), "base64url").toString());
  expect((await publicClient().auth.refreshSession({ refresh_token: session.refresh_token })).error).not.toBeNull();

  await page.getByRole("button", { name: "Sign out" }).click();
  await page.waitForURL("**/login");
  await page.goto("/login");
  await fillLogin(page, tester.email);
  await expect(status(page)).toHaveText(WRONG);
  await fillLogin(page, tester.email, "A-brand-new-password-1");
  await page.waitForURL("**/beta");
});

test("10. the block ends by itself, and a success resets the count", async ({ page }) => {
  const tester = await addTester();
  const hash = async () => (await db.from("login_attempts").select("*").single().throwOnError()).data!;
  await page.goto("/login");
  await fillLogin(page, tester.email, "wrong");
  await expect(status(page)).toHaveText(WRONG);
  await db.from("login_attempts").update({ failures: 10, blocked_until: new Date(Date.now() - 1000).toISOString() }).eq("email_hash", (await hash()).email_hash).throwOnError();
  await fillLogin(page, tester.email);
  await page.waitForURL("**/beta");
  expect(await hash()).toMatchObject({ failures: 0, blocked_until: null });
});

test("12. a forgotten password gives the same answer for everyone", async ({ page }) => {
  const tester = await addTester();
  const removed = await addTester("gale@example.com", "Gale");
  await db.from("testers").update({ active: false }).eq("user_id", removed.id).throwOnError();
  for (const email of ["nobody@example.com", removed.email, tester.email, tester.email, ADMIN.email]) {
    await page.goto("/login/forgot");
    await page.getByLabel("Email").fill(email);
    await page.getByRole("button", { name: "Send me a link" }).click();
    await expect(status(page)).toHaveText("If this address has an account, a link is on its way. Check your inbox.");
  }
  await mailTo(ADMIN.email);
  expect(box.current.mails.map((m) => m.to)).toEqual([tester.email, ADMIN.email]);
});

test("a used reset link says so", async ({ page }) => {
  await page.goto("/login/reset?token_hash=unknown");
  await page.getByLabel("Password", { exact: true }).fill(PASSWORD);
  await page.getByLabel("Confirm password").fill(PASSWORD);
  await page.getByRole("button", { name: "Save and sign in" }).click();
  await expect(status(page)).toHaveText("This link has expired or has already been used.");
});

// Security

test("15. the public key reads and runs nothing", async () => {
  const tester = await addTester();
  const signedIn = publicClient();
  expect((await signedIn.auth.signInWithPassword({ email: tester.email, password: PASSWORD })).error).toBeNull();
  for (const client of [publicClient(), signedIn]) {
    for (const table of ["invitations", "login_attempts"]) expect((await client.from(table).select("*")).error?.code, table).toBe("42501");
    for (const [fn, args] of [
      ["unconfirmed_accounts", {}],
      ["take_mail_slot", { p_email_hash: "x" }],
      ["take_login_attempt", { p_email_hash: "x" }],
      ["use_invitation", { p_token_hash: "x", p_user_id: tester.id, p_email: "x", p_pseudo: "x", p_network: "x", p_language: "x" }],
    ] as const) {
      expect((await client.rpc(fn, args)).error?.code, fn).toBe("42501");
    }
  }
  expect(url).toMatch(/localhost|127\.0\.0\.1/);
});

test("16. a tester can't create or cancel an invitation", async ({ page, browser }) => {
  const tester = await addTester();
  await signIn(page, tester.email);
  const admin = await adminPage(browser, PATHS.beta);
  const replay = async (name: string) => {
    const [sent] = await Promise.all([
      admin.waitForRequest((r) => r.method() === "POST" && !!r.headers()["next-action"]),
      admin.getByRole("button", { name }).click(),
    ]);
    const { "next-action": action, "content-type": type } = sent.headers();
    return () => page.request.post(sent.url(), { headers: { "next-action": action, "content-type": type, accept: "text/x-component" }, data: sent.postDataBuffer()!, maxRedirects: 0 });
  };
  const count = async () => (await db.from("invitations").select("id").throwOnError()).data!.length;
  const createAsTester = await replay("Create an invitation link");
  await expect.poll(count).toBe(1);
  await createAsTester();
  expect(await count()).toBe(1);

  const { data: row } = await db.from("invitations").select("*").single().throwOnError();
  const cancelAsTester = await replay("Cancel");
  await expect.poll(count).toBe(0);
  await db.from("invitations").insert(row).throwOnError();
  await cancelAsTester();
  expect(await count()).toBe(1);
});

test("17. the privacy page is up to date", async ({ page }) => {
  await page.goto("/privacy");
  await expect(page.getByText("the social network where Equipouet knows you")).toHaveCount(2);
  await expect(page.getByText("hashed", { exact: false }).first()).toBeVisible();
});
