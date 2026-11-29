import { NextResponse, type NextRequest } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";

const UUID = /^[0-9a-f-]{36}$/i;

export async function GET(request: NextRequest) {
  const token = request.nextUrl.searchParams.get("token") ?? "";
  let statut = "invalide";
  if (UUID.test(token)) {
    const { data } = await createAdminClient()
      .from("abonnes")
      .update({ confirme: true })
      .eq("token", token)
      .select("id");
    if (data?.length) statut = "confirme";
  }
  return NextResponse.redirect(new URL(`/abonnement?statut=${statut}`, request.url));
}
