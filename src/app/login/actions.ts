"use server";

import { redirect } from "next/navigation";
import { after } from "next/server";
import { clearLoginAttempts, sendConfirmation, sendPasswordLink, takeLoginAttempt } from "@/lib/accounts";
import { homeOf } from "@/lib/auth";
import { field, rawField, type FormState } from "@/lib/form";
import { passwordProblem } from "@/lib/join-labels";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";

// Same answer for an unknown address, a wrong password and a removed access.
const WRONG: FormState = { message: "Wrong email or password." };
const EXPIRED: FormState = { message: "This link has expired or has already been used." };

export async function login(formData: FormData): Promise<FormState> {
  const email = field(formData, "email").toLowerCase();
  const password = rawField(formData, "password");
  if (!(await takeLoginAttempt(email))) {
    return { message: "Too many attempts. Try again in 15 minutes, or choose a new password." };
  }

  const supabase = await createClient();
  const { data, error } = await supabase.auth.signInWithPassword({ email, password });
  // Supabase checks the password first: this answer is only for the owner of the account.
  if (error?.code === "email_not_confirmed") {
    await clearLoginAttempts(email);
    try {
      await sendConfirmation(email, password);
    } catch (e) {
      console.error("login: sendConfirmation", e);
      return { message: "Your email address isn't confirmed, and the link couldn't be sent. Please try again." };
    }
    return { message: "Confirm your email address first: use the link in your inbox." };
  }
  if (error?.code === "invalid_credentials" || error?.code === "validation_failed") return WRONG;
  if (error) {
    console.error("login", error.message);
    return { message: "Something went wrong, please try again." };
  }

  const home = await homeOf(data.user.id, data.user);
  if (!home) {
    await supabase.auth.signOut({ scope: "local" });
    return WRONG;
  }
  await clearLoginAttempts(email);
  redirect(home);
}

// Opens the space once the address is confirmed.
export async function confirmEmail(formData: FormData): Promise<FormState> {
  const supabase = await createClient();
  const { data, error } = await supabase.auth.verifyOtp({ type: "signup", token_hash: field(formData, "token_hash") });
  if (error || !data.user) return EXPIRED;
  redirect((await homeOf(data.user.id, data.user)) ?? "/login");
}

export async function requestPasswordLink(formData: FormData): Promise<FormState> {
  const email = field(formData, "email").toLowerCase();
  // Runs after the response: neither the message nor the response time tells who has an account.
  after(async () => {
    try {
      await sendPasswordLink(email);
    } catch (e) {
      console.error("requestPasswordLink", e);
    }
  });
  return { ok: true, message: "If this address has an account, a link is on its way. Check your inbox." };
}

export async function choosePassword(formData: FormData): Promise<FormState> {
  const password = rawField(formData, "password");
  // Checked first: the link works only once.
  const problem = passwordProblem(password, rawField(formData, "confirmation"));
  if (problem) return { message: problem };

  const supabase = await createClient();
  const { data, error } = await supabase.auth.verifyOtp({ type: "recovery", token_hash: field(formData, "token_hash") });
  if (error || !data.user) return EXPIRED;
  const { error: updateError } = await createAdminClient().auth.admin.updateUserById(data.user.id, { password });
  if (updateError) {
    console.error("choosePassword", updateError.message);
    await supabase.auth.signOut({ scope: "local" });
    return { message: "The password couldn't be saved. Please ask for a new link." };
  }
  const { error: signOutError } = await supabase.auth.signOut({ scope: "others" });
  if (signOutError) console.error("choosePassword: signOut", signOutError.message);
  await clearLoginAttempts(data.user.email!);
  redirect((await homeOf(data.user.id, data.user)) ?? "/login");
}
