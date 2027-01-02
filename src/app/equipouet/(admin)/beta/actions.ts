"use server";

import { refresh } from "next/cache";
import { deleteUnusedAccount } from "@/lib/accounts";
import { requireAdmin } from "@/lib/auth";
import { isBugStatus, SCREENSHOT_BUCKET } from "@/lib/beta-labels";
import { DUPLICATE, field, isUuid, type FormState } from "@/lib/form";
import { createAdminClient } from "@/lib/supabase/admin";

// Testers

async function findTester(formData: FormData) {
  const id = field(formData, "id");
  if (!isUuid(id)) return null;
  const { data } = await createAdminClient().from("testers").select("user_id, email, pseudo").eq("user_id", id).maybeSingle();
  return data as { user_id: string; email: string; pseudo: string } | null;
}

const NOT_FOUND: FormState = { message: "Not found, please reload the page." };

export async function setTesterAccess(formData: FormData): Promise<FormState> {
  await requireAdmin();
  const tester = await findTester(formData);
  if (!tester) return NOT_FOUND;
  const active = field(formData, "active") === "true";
  const { error } = await createAdminClient().from("testers").update({ active }).eq("user_id", tester.user_id);
  if (error) return { message: `Error: ${error.message}` };
  refresh();
  return {
    ok: true,
    message: active
      ? `Access restored. Add ${tester.email} back to the Google Drive folder.`
      : `Access removed. Remove ${tester.email} from the Google Drive folder too.`,
  };
}

// Deletes the account, and the email. Bugs stay, under "Former tester".
export async function deleteTester(formData: FormData): Promise<FormState> {
  await requireAdmin();
  const tester = await findTester(formData);
  if (!tester) return NOT_FOUND;
  const { error } = await createAdminClient().from("testers").delete().eq("user_id", tester.user_id);
  if (error) return { message: `Error: ${error.message}` };
  try {
    await deleteUnusedAccount(tester.user_id);
  } catch (e) {
    console.error("deleteTester", e);
  }
  refresh();
  return { ok: true };
}

// Versions

export async function saveVersion(formData: FormData): Promise<FormState> {
  await requireAdmin();
  const id = field(formData, "id");
  const fields = { number: field(formData, "number"), notes: field(formData, "notes"), drive_url: field(formData, "drive_url") };
  if (!fields.number || fields.number.length > 40) return { message: "Please enter a version number (40 characters max)." };
  if (fields.notes.length > 10000) return { message: "The notes are too long (10000 characters max)." };
  if (!URL.canParse(fields.drive_url) || !fields.drive_url.startsWith("https://drive.google.com/")) {
    return { message: "The link must start with https://drive.google.com/" };
  }
  if (id && !isUuid(id)) return NOT_FOUND;

  const versions = createAdminClient().from("beta_versions");
  const { error } = id ? await versions.update(fields).eq("id", id) : await versions.insert(fields);
  if (error?.code === DUPLICATE) return { message: "This version number already exists." };
  if (error) return { message: `Error: ${error.message}` };
  refresh();
  return { ok: true, message: id ? "Version updated." : `Version ${fields.number} is published.` };
}

// Bugs

export async function updateBug(formData: FormData): Promise<FormState> {
  await requireAdmin();
  const id = field(formData, "id");
  const status = field(formData, "status");
  const reply = field(formData, "reply");
  if (!isUuid(id) || !isBugStatus(status)) return NOT_FOUND;
  if (reply.length > 2000) return { message: "The reply is too long (2000 characters max)." };
  const { error } = await createAdminClient()
    .from("beta_bugs")
    .update({ status, reply: reply || null })
    .eq("id", id);
  if (error) return { message: `Error: ${error.message}` };
  refresh();
  return { ok: true, message: "Saved." };
}

export async function deleteBug(formData: FormData): Promise<FormState> {
  await requireAdmin();
  const id = field(formData, "id");
  if (!isUuid(id)) return NOT_FOUND;
  const admin = createAdminClient();
  const { data, error } = await admin.from("beta_bugs").delete().eq("id", id).select("screenshot_path").maybeSingle();
  if (error) return { message: `Error: ${error.message}` };
  if (data?.screenshot_path) {
    const { error: fileError } = await admin.storage.from(SCREENSHOT_BUCKET).remove([data.screenshot_path]);
    if (fileError) console.error("deleteBug: screenshot", fileError.message);
  }
  refresh();
  return { ok: true };
}
