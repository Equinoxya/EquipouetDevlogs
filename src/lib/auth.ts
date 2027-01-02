import "server-only";
import { redirect } from "next/navigation";
import { AGREEMENTS, type Space } from "@/lib/agreements";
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

const MEMBERS = { beta: "testers", translate: "translators" } as const;

// Ensures the user has access to a space, otherwise redirects. Checked in the database on every
// page and action, so that removing access takes effect right away.
// Doesn't check the confidentiality agreement: only for the agreement itself and signing out.
export async function requireMember<T = unknown>(space: Space, columns = "user_id") {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  const userId = data?.claims.sub;
  if (!userId) redirect("/login");
  const admin = createAdminClient();
  const table = MEMBERS[space];
  const { data: row, error } = await admin.from(table).select(`${columns}, agreement_version`).eq("user_id", userId).eq("active", true).maybeSingle();
  if (error) throw new Error(error.message);
  if (!row) redirect("/login");
  const member = row as unknown as T & { agreement_version: number | null };
  const agreed = member.agreement_version === AGREEMENTS[space].version;
  return { supabase, admin, table, userId, member, agreed };
}

// Same, for someone who accepted the current agreement.
async function requireAgreedMember<T>(space: Space, columns: string) {
  const { supabase, admin, member, agreed } = await requireMember<T>(space, columns);
  if (!agreed) redirect(`/${space}/agreement`);
  return { supabase, admin, member };
}

export async function requireTester() {
  const { member, ...rest } = await requireAgreedMember<{ user_id: string; pseudo: string }>("beta", "user_id, pseudo");
  return { ...rest, tester: member };
}

export async function requireTranslator() {
  const { member, ...rest } = await requireAgreedMember<{
    user_id: string;
    pseudo: string;
    languages: { id: string; name: string; status: LanguageStatus };
  }>("translate", "user_id, pseudo, languages(id, name, status)");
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
