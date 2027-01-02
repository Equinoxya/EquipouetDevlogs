"use server";

import { refresh } from "next/cache";
import { deleteUnusedAccount } from "@/lib/accounts";
import { requireAdmin } from "@/lib/auth";
import { DUPLICATE, field, isUuid, type FormState } from "@/lib/form";
import { createAdminClient } from "@/lib/supabase/admin";
import { createXmlUpload, getTranslators, isUploaded } from "@/lib/translate";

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

async function findTranslator(formData: FormData) {
  const id = field(formData, "id");
  return (await getTranslators()).find((t) => t.user_id === id);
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
