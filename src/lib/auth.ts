import "server-only";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

// Vérifie que l'utilisateur est l'admin (app_metadata.role = 'admin'). Sinon redirige.
export async function requireAdmin() {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  const claims = data?.claims;
  if (!claims) redirect("/login");
  const role = (claims.app_metadata as { role?: string } | undefined)?.role;
  if (role !== "admin") redirect("/login?erreur=non-admin");
  return { supabase, claims };
}
