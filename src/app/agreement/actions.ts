"use server";

import { redirect } from "next/navigation";
import { AGREEMENTS } from "@/lib/agreements";
import { requireMember } from "@/lib/auth";
import { field, type FormState } from "@/lib/form";

export async function acceptAgreement(formData: FormData): Promise<FormState> {
  const space = field(formData, "space");
  if (space !== "beta" && space !== "translate") return { message: "Something went wrong, please try again." };
  const { admin, table, userId, agreed } = await requireMember(space);
  if (agreed) redirect(`/${space}`);

  const { version } = AGREEMENTS[space];
  if (field(formData, "version") !== String(version)) {
    return { message: "The agreement has changed. Please reload the page to read the new one." };
  }
  if (!field(formData, "agree")) return { message: "You must tick the box to access this space." };

  const { error } = await admin
    .from(table)
    .update({ agreement_version: version, agreed_at: new Date().toISOString() })
    .eq("user_id", userId);
  if (error) {
    console.error("acceptAgreement", error.message);
    return { message: "Something went wrong, please try again." };
  }
  redirect(`/${space}`);
}
