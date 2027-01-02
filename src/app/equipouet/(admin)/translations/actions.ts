"use server";

import { refresh } from "next/cache";
import { accountId, deleteUnusedAccount, signInUrl, trySend } from "@/lib/accounts";
import { requireAdmin } from "@/lib/auth";
import { sendTranslatorInvite } from "@/lib/email";
import { DUPLICATE, field, isEmail, isUuid, type FormState } from "@/lib/form";
import { createAdminClient } from "@/lib/supabase/admin";
import { createXmlUpload, getLanguages, getTranslators, isUploaded } from "@/lib/translate";

const NOT_FOUND: FormState = { message: "Not found, please reload the page." };

// English texts

export async function createSourceUpload() {
  await requireAdmin();
  return createXmlUpload("source");
}

// The database reopens the languages marked as done (see supabase/schema.sql).
export async function publishSource(formData: FormData): Promise<FormState> {
  await requireAdmin();
  const number = field(formData, "number");
  const notes = field(formData, "notes");
  const path = field(formData, "file_path");
  const id = field(formData, "id");
  if (!isUuid(id)) return NOT_FOUND;
  if (!number || number.length > 40) return { message: "Please enter a version number (40 characters max)." };
  if (notes.length > 10000) return { message: "The note is too long (10000 characters max)." };
  if (!(await isUploaded("source", path))) return { message: "The file didn't arrive, please try again." };

  const admin = createAdminClient();
  const { error } = await admin.from("source_versions").insert({ id, number, notes, file_path: path });
  if (error?.code === DUPLICATE) {
    // Sent twice: the first one is already saved.
    const { data: saved } = await admin.from("source_versions").select("id").eq("id", id).maybeSingle();
    if (!saved) return { message: "This version number already exists." };
    refresh();
    return { ok: true, message: `Version ${number} is published.` };
  }
  if (error) return { message: `Error: ${error.message}` };
  refresh();
  return { ok: true, message: `Version ${number} is published.` };
}

export async function updateSourceNotes(formData: FormData): Promise<FormState> {
  await requireAdmin();
  const id = field(formData, "id");
  const notes = field(formData, "notes");
  if (!isUuid(id)) return NOT_FOUND;
  if (notes.length > 10000) return { message: "The note is too long (10000 characters max)." };
  const { error } = await createAdminClient().from("source_versions").update({ notes }).eq("id", id);
  if (error) return { message: `Error: ${error.message}` };
  refresh();
  return { ok: true, message: "Note updated." };
}

// Translators

async function findOrCreateLanguage(name: string): Promise<string> {
  const find = async () => (await getLanguages()).find((l) => l.name.toLowerCase() === name.toLowerCase())?.id;
  const existing = await find();
  if (existing) return existing;
  const { data, error } = await createAdminClient().from("languages").insert({ name }).select("id").single();
  if (data) return data.id;
  const created = error?.code === DUPLICATE && (await find());
  if (!created) throw new Error(error?.message);
  return created;
}

const same = (a: string, b: string) => a.toLowerCase() === b.toLowerCase();

export async function inviteTranslator(formData: FormData): Promise<FormState> {
  await requireAdmin();
  const email = field(formData, "email").toLowerCase();
  const pseudo = field(formData, "pseudo");
  const language = field(formData, "language");
  if (!isEmail(email)) return { message: "Please enter a valid email address." };
  if (!pseudo || pseudo.length > 40) return { message: "Please enter a nickname (40 characters max)." };
  if (!language || language.length > 40) return { message: "Please enter a language (40 characters max)." };

  const taken = { message: `${language} already has a translator.` };
  const translators = await getTranslators();
  if (translators.some((t) => t.email === email)) return { message: "This address is already invited." };
  if (translators.some((t) => same(t.pseudo, pseudo))) return { message: "This nickname is already taken." };
  if (translators.some((t) => t.active && same(t.languages.name, language))) return taken;

  try {
    const languageId = await findOrCreateLanguage(language);
    const userId = await accountId(email);
    const { error } = await createAdminClient().from("translators").insert({ user_id: userId, email, pseudo, language_id: languageId });
    if (error) {
      // Another invitation went first: don't leave an account without access.
      await deleteUnusedAccount(userId);
      if (error.code === DUPLICATE) return error.message.includes("active_language") ? taken : { message: "This address or nickname is already taken." };
      throw new Error(error.message);
    }
  } catch (e) {
    console.error("inviteTranslator", e);
    return { message: "The translator couldn't be created, please try again." };
  }

  const failure = await trySend(async () => sendTranslatorInvite(email, pseudo, language, await signInUrl(email, "translate")));
  refresh();
  if (failure) return { message: `${pseudo} was added, but the email couldn't be sent (${failure}). Use "Resend invitation".` };
  return { ok: true, message: `${pseudo} is invited.` };
}

async function findTranslator(formData: FormData) {
  const id = field(formData, "id");
  return (await getTranslators()).find((t) => t.user_id === id);
}

export async function resendTranslatorInvite(formData: FormData): Promise<FormState> {
  await requireAdmin();
  const translator = await findTranslator(formData);
  if (!translator) return NOT_FOUND;
  const failure = await trySend(async () =>
    sendTranslatorInvite(translator.email, translator.pseudo, translator.languages.name, await signInUrl(translator.email, "translate")),
  );
  return failure ? { message: `The email couldn't be sent (${failure}).` } : { ok: true, message: "Invitation sent." };
}

export async function setTranslatorAccess(formData: FormData): Promise<FormState> {
  await requireAdmin();
  const translator = await findTranslator(formData);
  if (!translator) return NOT_FOUND;
  const active = field(formData, "active") === "true";
  const { error } = await createAdminClient().from("translators").update({ active }).eq("user_id", translator.user_id);
  if (error?.code === DUPLICATE) return { message: `${translator.languages.name} now has another translator.` };
  if (error) return { message: `Error: ${error.message}` };
  refresh();
  return { ok: true, message: active ? "Access restored." : "Access removed." };
}

// Deletes the email, the nickname and the unused account. Files stay, under "Former translator".
export async function deleteTranslator(formData: FormData): Promise<FormState> {
  await requireAdmin();
  const translator = await findTranslator(formData);
  if (!translator) return NOT_FOUND;
  const { error } = await createAdminClient().from("translators").delete().eq("user_id", translator.user_id);
  if (error) return { message: `Error: ${error.message}` };
  try {
    await deleteUnusedAccount(translator.user_id);
  } catch (e) {
    console.error("deleteTranslator", e);
  }
  refresh();
  return { ok: true };
}
