"use server";

import { redirect } from "next/navigation";
import { after } from "next/server";
import { spacesOf } from "@/lib/auth";
import { sendLogin } from "@/lib/email";
import { field, type FormState } from "@/lib/form";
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

// Testers and translators share the sign-in page. Someone who is both has one delay only.
async function findMember(email: string) {
  const admin = createAdminClient();
  for (const table of ["testers", "translators"] as const) {
    const { data, error } = await admin.from(table).select("user_id, login_sent_at").eq("email", email).eq("active", true).maybeSingle();
    if (error) throw new Error(error.message);
    if (data) return { table, userId: data.user_id as string, last: data.login_sent_at as string | null };
  }
  return null;
}

async function sendLoginLink(email: string) {
  const member = await findMember(email);
  if (!member) return;
  const { table, userId, last } = member;
  if (last && Date.now() - new Date(last).getTime() < RESEND_DELAY_MS) return;

  // Only saved if nobody else did in the meantime: parallel requests send one email only.
  const admin = createAdminClient();
  const slot = admin.from(table).update({ login_sent_at: new Date().toISOString() }).eq("user_id", userId);
  const { data: taken, error: slotError } = await (last ? slot.eq("login_sent_at", last) : slot.is("login_sent_at", null)).select("user_id");
  if (slotError) return console.error("sendLoginLink", slotError.message);
  if (!taken.length) return;

  try {
    const { data, error: linkError } = await admin.auth.admin.generateLink({ type: "magiclink", email });
    if (linkError) throw linkError;
    await sendLogin(email, `${siteUrl()}/login/confirm?token_hash=${data.properties.hashed_token}`);
  } catch (e) {
    console.error("sendLoginLink", e);
    // Nothing was sent: let them try again right away.
    await admin.from(table).update({ login_sent_at: null }).eq("user_id", userId);
  }
}

export async function confirmLogin(formData: FormData): Promise<FormState> {
  const supabase = await createClient();
  const { data, error } = await supabase.auth.verifyOtp({ type: "email", token_hash: field(formData, "token_hash") });
  if (error || !data.user) return { message: "This link has expired or has already been used." };
  const { tester, translator } = await spacesOf(data.user.id);
  redirect(translator && !tester ? "/translate" : "/beta");
}
