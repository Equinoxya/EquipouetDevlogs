"use server";

import { refresh } from "next/cache";
import { requireAdmin } from "@/lib/auth";
import { field, isUuid, type FormState } from "@/lib/form";
import { newInvitation } from "@/lib/invitations";
import { createAdminClient } from "@/lib/supabase/admin";

export async function createInvitation(formData: FormData): Promise<FormState> {
  await requireAdmin();
  const space = field(formData, "space");
  const note = field(formData, "note");
  if (space !== "beta" && space !== "translate") return { message: "Not found, please reload the page." };
  if (note.length > 100) return { message: "The note is too long (100 characters max)." };
  const link = await newInvitation(space, note);
  refresh();
  return { ok: true, message: "Copy this link now: it won't be shown again. It works once, for 7 days. Send it in a private message.", link };
}

export async function cancelInvitation(formData: FormData): Promise<FormState> {
  await requireAdmin();
  const id = field(formData, "id");
  if (!isUuid(id)) return { message: "Not found, please reload the page." };
  const { error } = await createAdminClient().from("invitations").delete().eq("id", id).is("used_at", null);
  if (error) return { message: `Error: ${error.message}` };
  refresh();
  return { ok: true };
}
