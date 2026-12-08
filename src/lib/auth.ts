import "server-only";
import { redirect } from "next/navigation";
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
