import "server-only";
import { siteUrl } from "@/lib/posts";
import { createAdminClient } from "@/lib/supabase/admin";

// Sign-in accounts of the invited people. Someone can be a tester and a translator with one account.

// Account of this address, created if needed.
export async function accountId(email: string): Promise<string> {
  const { auth } = createAdminClient();
  const { data, error } = await auth.admin.createUser({ email, email_confirm: true });
  if (data.user) return data.user.id;
  if (error?.code !== "email_exists") throw error ?? new Error("Account not created");
  // The address already has an account (the admin's own, for example).
  const { data: link, error: linkError } = await auth.admin.generateLink({ type: "magiclink", email });
  if (linkError) throw linkError;
  return link.user.id;
}

// One-time sign-in link, valid for one hour. A new link replaces the previous one.
// "space" is the space to open for someone who has both.
export async function signInUrl(email: string, space?: "beta" | "translate"): Promise<string> {
  const { data, error } = await createAdminClient().auth.admin.generateLink({ type: "magiclink", email });
  if (error) throw error;
  const params = new URLSearchParams({ token_hash: data.properties.hashed_token });
  if (space) params.set("space", space);
  return `${siteUrl()}/login/confirm?${params}`;
}

// Deletes the account, unless it still gives access to another space or to the admin area.
export async function deleteUnusedAccount(userId: string) {
  const admin = createAdminClient();
  for (const table of ["testers", "translators"]) {
    const { data, error } = await admin.from(table).select("user_id").eq("user_id", userId);
    if (error) throw new Error(error.message);
    if (data.length) return;
  }
  const { data, error } = await admin.auth.admin.getUserById(userId);
  if (error) throw error;
  if (data.user.app_metadata.role === "admin") return;
  const { error: deleteError } = await admin.auth.admin.deleteUser(userId);
  if (deleteError) throw deleteError;
}

// Sends an email and returns the reason if it failed.
export async function trySend(send: () => Promise<void>): Promise<string | null> {
  try {
    await send();
    return null;
  } catch (e) {
    console.error("trySend", e);
    return e instanceof Error ? e.message : "unknown error";
  }
}
