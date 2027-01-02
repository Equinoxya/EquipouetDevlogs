"use server";

import { redirect } from "next/navigation";
import { after } from "next/server";
import { requireMember, requireTester } from "@/lib/auth";
import { isSeverity, SCREENSHOT_BUCKET, SCREENSHOT_TYPES } from "@/lib/beta-labels";
import { sendBugAlert } from "@/lib/email";
import { DUPLICATE, field, isUuid, type FormState } from "@/lib/form";
import { site } from "@/content/site";

const SCREENSHOT_PATH = /^[0-9a-f-]{36}\.(jpg|png|webp)$/;

// One-time permission to upload a single file to the private bucket.
export async function createScreenshotUpload(type: string): Promise<{ path: string; token: string } | null> {
  const { admin } = await requireTester();
  if (typeof type !== "string" || !Object.hasOwn(SCREENSHOT_TYPES, type)) return null;
  const path = `${crypto.randomUUID()}.${SCREENSHOT_TYPES[type]}`;
  const { data, error } = await admin.storage.from(SCREENSHOT_BUCKET).createSignedUploadUrl(path);
  if (error) {
    console.error("createScreenshotUpload", error.message);
    return null;
  }
  return { path, token: data.token };
}

export async function reportBug(formData: FormData): Promise<FormState> {
  const { admin, tester } = await requireTester();
  const id = field(formData, "id");
  const title = field(formData, "title");
  const description = field(formData, "description");
  const severity = field(formData, "severity");
  const versionId = field(formData, "version_id");
  const screenshotPath = field(formData, "screenshot_path");

  if (!title || title.length > 100) return { message: "Please enter a title (100 characters max)." };
  if (!description || description.length > 4000) return { message: "Please describe the bug (4000 characters max)." };
  if (!isSeverity(severity)) return { message: "Please choose a severity." };
  if (!isUuid(id) || !isUuid(versionId) || (screenshotPath && !SCREENSHOT_PATH.test(screenshotPath))) {
    return { message: "Something went wrong, please reload the page and try again." };
  }

  const { data: bug, error } = await admin
    .from("beta_bugs")
    .insert({
      id,
      tester_id: tester.user_id,
      version_id: versionId,
      title,
      description,
      severity,
      screenshot_path: screenshotPath || null,
    })
    .select("beta_versions(number)")
    .single();

  if (error?.code === DUPLICATE) {
    // Sent twice: the first one is already saved.
    const { data: mine } = await admin.from("beta_bugs").select("id").eq("id", id).eq("tester_id", tester.user_id).maybeSingle();
    if (!mine) return { message: "Something went wrong, please try again." };
  } else if (error) {
    console.error("reportBug", error.message);
    return { message: "Something went wrong, please try again." };
  } else {
    const { beta_versions } = bug as unknown as { beta_versions: { number: string } };
    // After the response: a failed email never blocks the report.
    after(async () => {
      try {
        await sendBugAlert(process.env.ADMIN_EMAIL || site.contact, {
          id,
          title,
          description,
          severity,
          pseudo: tester.pseudo,
          version: beta_versions.number,
        });
      } catch (e) {
        console.error("sendBugAlert", e);
      }
    });
  }
  return { ok: true };
}

export async function leaveBeta() {
  const { supabase } = await requireMember("beta");
  await supabase.auth.signOut({ scope: "local" });
  redirect("/login");
}
