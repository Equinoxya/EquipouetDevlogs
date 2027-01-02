import "server-only";
import { createHash } from "node:crypto";
import { homeOf } from "@/lib/auth";
import { sendConfirmAccount, sendNewPassword } from "@/lib/email";
import { siteUrl } from "@/lib/posts";
import { createAdminClient } from "@/lib/supabase/admin";

// Accounts of the invited people. Someone can be a tester and a translator with one account.
// Supabase hashes the passwords: they are never saved or logged here.

export const sha256 = (text: string) => createHash("sha256").update(text).digest("hex");

// One-time links, valid for one hour. A new link replaces the previous one.

// Supabase needs the password again: confirming an address with another kind of link erases it.
async function confirmationUrl(email: string, password: string) {
  const { data, error } = await createAdminClient().auth.admin.generateLink({ type: "signup", email, password });
  if (error) throw error;
  return `${siteUrl()}/login/confirm?token_hash=${data.properties.hashed_token}`;
}

// Fails for an address without an account.
async function passwordLink(email: string) {
  const { data, error } = await createAdminClient().auth.admin.generateLink({ type: "recovery", email });
  if (error) throw error;
  return { url: `${siteUrl()}/login/reset?token_hash=${data.properties.hashed_token}`, user: data.user };
}

// Sends at most one email per minute to an address. A failed one can be asked again right away.
async function sendOncePerMinute(email: string, send: () => Promise<void>) {
  const admin = createAdminClient();
  const { data: free, error } = await admin.rpc("take_mail_slot", { p_email_hash: sha256(email) });
  if (error) throw new Error(error.message);
  if (!free) return;
  try {
    await send();
  } catch (e) {
    await admin.from("login_attempts").update({ mail_sent_at: null }).eq("email_hash", sha256(email));
    throw e;
  }
}

// The password must be the right one: it becomes the password of the account.
export const sendConfirmation = (email: string, password: string) =>
  sendOncePerMinute(email, async () => sendConfirmAccount(email, await confirmationUrl(email, password)));

// Does nothing for an address without access.
export const sendPasswordLink = (email: string) =>
  sendOncePerMinute(email, async () => {
    const link = await passwordLink(email).catch((e) => {
      if (e.code === "user_not_found") return null;
      throw e;
    });
    if (link && (await homeOf(link.user.id, link.user))) await sendNewPassword(email, link.url);
  });

// Login attempts, counted per address.

export async function takeLoginAttempt(email: string): Promise<boolean> {
  const { data, error } = await createAdminClient().rpc("take_login_attempt", { p_email_hash: sha256(email) });
  if (error) throw new Error(error.message);
  return data;
}

export async function clearLoginAttempts(email: string) {
  const { error } = await createAdminClient()
    .from("login_attempts")
    .update({ failures: 0, blocked_until: null })
    .eq("email_hash", sha256(email));
  if (error) console.error("clearLoginAttempts", error.message);
}

export async function unconfirmedAccounts(): Promise<Set<string>> {
  const { data, error } = await createAdminClient().rpc("unconfirmed_accounts");
  if (error) throw new Error(error.message);
  return new Set(data as string[]);
}

// Creates an account whose address isn't confirmed yet. Null if the address already has one.
export async function createAccount(email: string, password: string): Promise<string | null> {
  const { auth } = createAdminClient();
  const create = () => auth.admin.createUser({ email, password, email_confirm: false });
  let { data, error } = await create();
  if (error?.code === "email_exists") {
    // Left by a sign-up that was cut short: start again.
    const { user } = await passwordLink(email);
    if (user.email_confirmed_at || !(await deleteUnusedAccount(user.id))) return null;
    ({ data, error } = await create());
    if (error?.code === "email_exists") return null;
  }
  if (!data.user) throw error ?? new Error("Account not created");
  return data.user.id;
}

// Deletes the account, unless it still gives access to another space or to the admin area.
export async function deleteUnusedAccount(userId: string): Promise<boolean> {
  const admin = createAdminClient();
  for (const table of ["testers", "translators"]) {
    const { data, error } = await admin.from(table).select("user_id").eq("user_id", userId);
    if (error) throw new Error(error.message);
    if (data.length) return false;
  }
  const { data, error } = await admin.auth.admin.getUserById(userId);
  if (error) throw error;
  if (data.user.app_metadata.role === "admin") return false;
  const { error: deleteError } = await admin.auth.admin.deleteUser(userId);
  if (deleteError) throw deleteError;
  return true;
}
