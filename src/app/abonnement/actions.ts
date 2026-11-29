"use server";

import { createAdminClient } from "@/lib/supabase/admin";
import { sendConfirmationEmail } from "@/lib/email";

export type SubscribeState = { ok?: boolean; message?: string };

export async function subscribe(_prev: SubscribeState, formData: FormData): Promise<SubscribeState> {
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  if (formData.get("site")) return { ok: true, message: "Merci !" }; // pot de miel anti-bot
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 254) {
    return { message: "Adresse mail invalide." };
  }

  const admin = createAdminClient();
  const { data: existing } = await admin
    .from("abonnes")
    .select("token, confirme")
    .eq("email", email)
    .maybeSingle();

  // Même réponse dans tous les cas : on ne révèle pas qui est abonné.
  const done = { ok: true, message: "Vérifie ta boîte mail pour confirmer ton abonnement." };
  if (existing?.confirme) return done;

  let token = existing?.token as string | undefined;
  if (!token) {
    const { data, error } = await admin.from("abonnes").insert({ email }).select("token").single();
    if (error) return { message: "Oups, réessaie plus tard." };
    token = data.token;
  }

  try {
    await sendConfirmationEmail(email, token!);
  } catch (e) {
    console.error("sendConfirmationEmail", e);
    return { message: "Impossible d'envoyer le mail de confirmation pour l'instant." };
  }
  return done;
}
