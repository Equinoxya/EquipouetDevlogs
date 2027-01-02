import "server-only";
import { redirect } from "next/navigation";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";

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

// Ensures the user is an active beta tester, otherwise redirects. Checked in the database on every
// page and action, so that removing access takes effect right away.
export async function requireTester() {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  const userId = data?.claims.sub;
  if (!userId) redirect("/beta/login");
  const admin = createAdminClient();
  const { data: tester, error } = await admin
    .from("testers")
    .select("user_id, pseudo")
    .eq("user_id", userId)
    .eq("active", true)
    .maybeSingle();
  if (error) throw new Error(error.message);
  if (!tester) redirect("/beta/login");
  return { supabase, admin, tester: tester as { user_id: string; pseudo: string } };
}
