"use server";

import { redirect } from "next/navigation";
import { createAccount, deleteUnusedAccount, sendConfirmation, sha256 } from "@/lib/accounts";
import { DUPLICATE, field, isEmail, rawField, type FormState } from "@/lib/form";
import { findInvitation } from "@/lib/invitations";
import { OTHER, passwordProblem } from "@/lib/join-labels";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";

const INVALID: FormState = { message: "This invitation is no longer valid. Ask Equipouet for a new one." };
const RETRY: FormState = { message: "Something went wrong, please try again." };

// Value of a list, or of its "Other" field.
function choice(formData: FormData, name: string) {
  const value = field(formData, name);
  return value === OTHER ? field(formData, `${name}_other`) : value;
}

// Uses an invitation: creates an account, or adds the access to the signed-in one.
export async function join(formData: FormData): Promise<FormState> {
  const token = field(formData, "token");
  const invitation = await findInvitation(token);
  if (!invitation) return INVALID;
  const translator = invitation.space === "translate";

  const network = choice(formData, "network");
  const pseudo = field(formData, "pseudo");
  const language = translator ? choice(formData, "language") : null;
  if (!network || network.length > 40) return { message: "Please choose a network (40 characters max)." };
  if (!pseudo || pseudo.length > 40) return { message: "Please enter a nickname (40 characters max)." };
  if (translator && (!language || language.length > 40)) return { message: "Please choose a language (40 characters max)." };

  const { data } = await (await createClient()).auth.getClaims();
  let userId = data?.claims.sub;
  let email = data?.claims.email?.toLowerCase();
  const isNew = !userId || !email;

  if (isNew) {
    email = field(formData, "email").toLowerCase();
    const password = rawField(formData, "password");
    if (!isEmail(email)) return { message: "Please enter a valid email address." };
    const problem = passwordProblem(password, rawField(formData, "confirmation"), [email, pseudo]);
    if (problem) return { message: problem };
    try {
      const created = await createAccount(email, password);
      if (!created) return { message: "This address already has an account. Sign in first, then open this link again." };
      userId = created;
    } catch (e) {
      console.error("join: createAccount", e);
      return RETRY;
    }
  }

  // One transaction: the invitation is only used if the access is created.
  const { data: space, error } = await createAdminClient().rpc("use_invitation", {
    p_token_hash: sha256(token),
    p_user_id: userId,
    p_email: email,
    p_pseudo: pseudo,
    p_network: network,
    p_language: language,
  });
  if (error || !space) {
    if (isNew) await deleteUnusedAccount(userId!).catch((e) => console.error("join: deleteUnusedAccount", e));
    if (!error) return INVALID;
    if (error.code !== DUPLICATE) {
      console.error("join: use_invitation", error.message);
      return RETRY;
    }
    if (error.message.includes("pseudo")) return { message: "This nickname is already taken." };
    if (error.message.includes("active_language")) return { message: `${language} already has a translator.` };
    return { message: "This account already has access to this space." };
  }
  if (!isNew) redirect(`/${space}`);

  try {
    await sendConfirmation(email!, rawField(formData, "password"));
  } catch (e) {
    // The account exists: signing in sends the link again.
    console.error("join: sendConfirmation", e);
  }
  redirect("/join/sent");
}

export async function switchAccount(formData: FormData) {
  await (await createClient()).auth.signOut({ scope: "local" });
  redirect(`/join/${encodeURIComponent(field(formData, "token"))}`);
}
