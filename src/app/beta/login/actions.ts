"use server";

import { redirect } from "next/navigation";
import { after } from "next/server";
import { field } from "@/lib/beta";
import type { FormState } from "@/lib/beta-labels";
import { sendBetaLogin } from "@/lib/email";
import { siteUrl } from "@/lib/posts";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";

const RESEND_DELAY_MS = 60 * 1000;

export async function requestLoginLink(formData: FormData): Promise<FormState> {
  const email = field(formData, "email").toLowerCase();
  // Runs after the response: neither the message nor the response time tells who is invited.
  after(() => sendLoginLink(email));
  return { ok: true, message: "If this address is invited, a sign-in link is on its way. Check your inbox." };
}

async function sendLoginLink(email: string) {
  const admin = createAdminClient();
  const { data: tester, error } = await admin
    .from("testers")
    .select("user_id, login_sent_at")
    .eq("email", email)
    .eq("active", true)
    .maybeSingle();
  if (error) return console.error("sendLoginLink", error.message);
  if (!tester) return;
  const last: string | null = tester.login_sent_at;
  if (last && Date.now() - new Date(last).getTime() < RESEND_DELAY_MS) return;

  // Only saved if nobody else did in the meantime: parallel requests send one email only.
  const slot = admin.from("testers").update({ login_sent_at: new Date().toISOString() }).eq("user_id", tester.user_id);
  const { data: taken, error: slotError } = await (last ? slot.eq("login_sent_at", last) : slot.is("login_sent_at", null)).select("user_id");
  if (slotError) return console.error("sendLoginLink", slotError.message);
  if (!taken.length) return;

  try {
    const { data, error: linkError } = await admin.auth.admin.generateLink({ type: "magiclink", email });
    if (linkError) throw linkError;
    await sendBetaLogin(email, `${siteUrl()}/beta/login/confirm?token_hash=${data.properties.hashed_token}`);
  } catch (e) {
    console.error("sendLoginLink", e);
    // Nothing was sent: let the tester try again right away.
    await admin.from("testers").update({ login_sent_at: null }).eq("user_id", tester.user_id);
  }
}

export async function confirmLogin(formData: FormData): Promise<FormState> {
  const supabase = await createClient();
  const { error } = await supabase.auth.verifyOtp({ type: "email", token_hash: field(formData, "token_hash") });
  if (error) return { message: "This link has expired or has already been used." };
  redirect("/beta");
}
