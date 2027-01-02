import "server-only";
import { redirect } from "next/navigation";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import type { LanguageStatus } from "@/lib/translate-labels";

// Ensures the user is the admin (app_metadata.role = 'admin'), otherwise redirects.
export async function requireAdmin() {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  const claims = data?.claims;
  if (!claims) redirect("/equipouet/login");
  const role = (claims.app_metadata as { role?: string } | undefined)?.role;
  if (role !== "admin") redirect("/equipouet/login?error=not-admin");
  return { supabase, claims };
}

// Ensures the user has access to a space, otherwise redirects. Checked in the database on every
// page and action, so that removing access takes effect right away.
async function requireMember<T>(table: "testers" | "translators", columns: string) {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  const userId = data?.claims.sub;
  if (!userId) redirect("/login");
  const admin = createAdminClient();
  const { data: member, error } = await admin.from(table).select(columns).eq("user_id", userId).eq("active", true).maybeSingle();
  if (error) throw new Error(error.message);
  if (!member) redirect("/login");
  return { supabase, admin, member: member as T };
}

export async function requireTester() {
  const { member, ...rest } = await requireMember<{ user_id: string; pseudo: string }>("testers", "user_id, pseudo");
  return { ...rest, tester: member };
}

export async function requireTranslator() {
  const { member, ...rest } = await requireMember<{
    user_id: string;
    pseudo: string;
    languages: { id: string; name: string; status: LanguageStatus };
  }>("translators", "user_id, pseudo, languages(id, name, status)");
  return { ...rest, translator: member };
}

// Spaces this account can open.
export async function spacesOf(userId: string) {
  const admin = createAdminClient();
  const has = async (table: string) => {
    const { data, error } = await admin.from(table).select("user_id").eq("user_id", userId).eq("active", true);
    if (error) throw new Error(error.message);
    return data.length > 0;
  };
  const [tester, translator] = await Promise.all([has("testers"), has("translators")]);
  return { tester, translator };
}
