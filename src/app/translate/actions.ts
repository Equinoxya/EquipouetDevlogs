"use server";

import { refresh } from "next/cache";
import { redirect } from "next/navigation";
import { after } from "next/server";
import { requireMember, requireTranslator } from "@/lib/auth";
import { sendTranslationAlert } from "@/lib/email";
import { DUPLICATE, field, isUuid, type FormState } from "@/lib/form";
import { createXmlUpload, isUploaded } from "@/lib/translate";
import { isLanguageStatus } from "@/lib/translate-labels";
import { site } from "@/content/site";

export async function createTranslationUpload() {
  await requireTranslator();
  return createXmlUpload("translation");
}

export async function sendTranslation(formData: FormData): Promise<FormState> {
  const { admin, translator } = await requireTranslator();
  const id = field(formData, "id");
  const versionId = field(formData, "version_id");
  const path = field(formData, "file_path");
  const retry = { message: "Something went wrong, please try again." };
  if (!isUuid(id) || !isUuid(versionId)) return retry;
  if (!(await isUploaded("translation", path))) return { message: "The file didn't arrive, please try again." };

  const language = translator.languages;
  const { data, error } = await admin
    .from("translation_files")
    .insert({ id, language_id: language.id, source_version_id: versionId, translator_id: translator.user_id, file_path: path })
    .select("source_versions(number)")
    .single();

  if (error?.code === DUPLICATE) {
    // Sent twice: the first one is already saved.
    const { data: mine } = await admin.from("translation_files").select("id").eq("id", id).eq("translator_id", translator.user_id).maybeSingle();
    if (!mine) return retry;
  } else if (error) {
    console.error("sendTranslation", error.message);
    return retry;
  } else {
    const { source_versions } = data as unknown as { source_versions: { number: string } };
    // After the response: a failed email never blocks the translator.
    after(async () => {
      try {
        await sendTranslationAlert(process.env.ADMIN_EMAIL || site.contact, {
          languageId: language.id,
          language: language.name,
          pseudo: translator.pseudo,
          version: source_versions.number,
        });
      } catch (e) {
        console.error("sendTranslationAlert", e);
      }
    });
  }
  refresh();
  return { ok: true, message: "Thank you! Your file is saved." };
}

export async function setLanguageStatus(formData: FormData): Promise<FormState> {
  const { admin, translator } = await requireTranslator();
  const status = field(formData, "status");
  if (!isLanguageStatus(status)) return { message: "Please choose a status." };
  const { error } = await admin.from("languages").update({ status }).eq("id", translator.languages.id);
  if (error) return { message: "Something went wrong, please try again." };
  refresh();
  return { ok: true, message: "Saved." };
}

export async function leaveTranslate() {
  const { supabase } = await requireMember("translate");
  await supabase.auth.signOut({ scope: "local" });
  redirect("/login");
}
