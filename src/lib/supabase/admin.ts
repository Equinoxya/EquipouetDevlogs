import "server-only";
import { createClient } from "@supabase/supabase-js";

// Clé secrète : contourne la RLS. Serveur uniquement.
export function createAdminClient() {
  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SECRET_KEY!,
    { auth: { persistSession: false, autoRefreshToken: false } },
  );
}
