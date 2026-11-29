"use server";

import { createAdminClient } from "@/lib/supabase/admin";
import { sendConfirmationEmail } from "@/lib/email";

export type SubscribeState = { ok?: boolean; message?: string };

export async function subscribe(_prev: SubscribeState, formData: FormData): Promise<SubscribeState> {
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  if (formData.get("site")) return { ok: true, message: "Thanks!" }; // honeypot
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 254) {
    return { message: "Please enter a valid email address." };
  }

  const admin = createAdminClient();
  const { data: existing } = await admin
    .from("abonnes")
    .select("token, confirme")
    .eq("email", email)
    .maybeSingle();

  // Same response either way: don't reveal who is subscribed.
  const done = { ok: true, message: "Check your inbox to confirm your subscription." };
  if (existing?.confirme) return done;

  let token = existing?.token as string | undefined;
  if (!token) {
    const { data, error } = await admin.from("abonnes").insert({ email }).select("token").single();
    if (error) return { message: "Something went wrong, please try again later." };
    token = data.token;
  }

  try {
    await sendConfirmationEmail(email, token!);
  } catch (e) {
    console.error("sendConfirmationEmail", e);
    return { message: "We couldn't send the confirmation email right now." };
  }
  return done;
}
