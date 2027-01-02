"use server";

import { refresh } from "next/cache";
import { accountId, deleteUnusedAccount, signInUrl, trySend } from "@/lib/accounts";
import { requireAdmin } from "@/lib/auth";
import { getScenes } from "@/lib/beta";
import { isBugStatus, SCREENSHOT_BUCKET } from "@/lib/beta-labels";
import { sendBetaInvite } from "@/lib/email";
import { DUPLICATE, field, isEmail, isUuid, type FormState } from "@/lib/form";
import { createAdminClient } from "@/lib/supabase/admin";

// Testers

export async function inviteTester(formData: FormData): Promise<FormState> {
  await requireAdmin();
  const email = field(formData, "email").toLowerCase();
  const pseudo = field(formData, "pseudo");
  if (!isEmail(email)) return { message: "Please enter a valid email address." };
  if (!pseudo || pseudo.length > 40) return { message: "Please enter a nickname (40 characters max)." };

  const admin = createAdminClient();
  const { data: testers, error: readError } = await admin.from("testers").select("email, pseudo");
  if (readError) return { message: `Error: ${readError.message}` };
  if (testers.some((t) => t.email === email)) return { message: "This address is already invited." };
  if (testers.some((t) => t.pseudo.toLowerCase() === pseudo.toLowerCase())) return { message: "This nickname is already taken." };

  try {
    const { error } = await admin.from("testers").insert({ user_id: await accountId(email), email, pseudo });
    if (error?.code === DUPLICATE) return { message: "This address or nickname is already taken." };
    if (error) throw error;
  } catch (e) {
    console.error("inviteTester", e);
    return { message: "The tester couldn't be created, please try again." };
  }

  const failure = await trySend(async () => sendBetaInvite(email, pseudo, await signInUrl(email, "beta")));
  refresh();
  if (failure) return { message: `${pseudo} was added, but the email couldn't be sent (${failure}). Use "Resend invitation".` };
  return { ok: true, message: `${pseudo} is invited. Add ${email} to the Google Drive folder.` };
}

async function findTester(formData: FormData) {
  const id = field(formData, "id");
  if (!isUuid(id)) return null;
  const { data } = await createAdminClient().from("testers").select("user_id, email, pseudo").eq("user_id", id).maybeSingle();
  return data as { user_id: string; email: string; pseudo: string } | null;
}

const NOT_FOUND: FormState = { message: "Not found, please reload the page." };

export async function resendInvite(formData: FormData): Promise<FormState> {
  await requireAdmin();
  const tester = await findTester(formData);
  if (!tester) return NOT_FOUND;
  const failure = await trySend(async () => sendBetaInvite(tester.email, tester.pseudo, await signInUrl(tester.email, "beta")));
  return failure ? { message: `The email couldn't be sent (${failure}).` } : { ok: true, message: "Invitation sent." };
}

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

// Deletes the account, the email and the results. Bugs stay, under "Former tester".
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

// Scenes

export async function saveScene(formData: FormData): Promise<FormState> {
  await requireAdmin();
  const id = field(formData, "id");
  const fields = { title: field(formData, "title"), instructions: field(formData, "instructions") };
  if (!fields.title || fields.title.length > 100) return { message: "Please enter a title (100 characters max)." };
  if (fields.instructions.length > 2000) return { message: "The instructions are too long (2000 characters max)." };
  if (id && !isUuid(id)) return NOT_FOUND;

  const scenes = createAdminClient().from("beta_scenes");
  const { error } = id
    ? await scenes.update(fields).eq("id", id)
    : await scenes.insert({ ...fields, position: ((await getScenes()).at(-1)?.position ?? 0) + 1 });
  if (error) return { message: `Error: ${error.message}` };
  refresh();
  return { ok: true, message: id ? "Scene updated." : "Scene added." };
}

export async function moveScene(formData: FormData) {
  await requireAdmin();
  const scenes = await getScenes();
  const from = scenes.findIndex((s) => s.id === field(formData, "id"));
  const to = from + (field(formData, "direction") === "up" ? -1 : 1);
  if (from < 0 || to < 0 || to >= scenes.length) return;
  [scenes[from], scenes[to]] = [scenes[to], scenes[from]];
  const { error } = await createAdminClient()
    .from("beta_scenes")
    .upsert(scenes.map((s, i) => ({ ...s, position: i + 1 })));
  if (error) throw new Error(error.message);
  refresh();
}

export async function archiveScene(formData: FormData) {
  await requireAdmin();
  const id = field(formData, "id");
  if (!isUuid(id)) return;
  const { error } = await createAdminClient()
    .from("beta_scenes")
    .update({ archived: field(formData, "archived") === "true" })
    .eq("id", id);
  if (error) throw new Error(error.message);
  refresh();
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
