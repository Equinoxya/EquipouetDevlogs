import { NextResponse, type NextRequest } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";

const UUID = /^[0-9a-f-]{36}$/i;

async function unsubscribe(token: string) {
  if (!UUID.test(token)) return false;
  const { data } = await createAdminClient().from("abonnes").delete().eq("token", token).select("id");
  return !!data?.length;
}

// Lien cliqué dans le mail
export async function GET(request: NextRequest) {
  const ok = await unsubscribe(request.nextUrl.searchParams.get("token") ?? "");
  return NextResponse.redirect(
    new URL(`/abonnement?statut=${ok ? "desabonne" : "invalide"}`, request.url),
  );
}

// Désabonnement en un clic (en-tête List-Unsubscribe-Post, Gmail/Apple Mail)
export async function POST(request: NextRequest) {
  await unsubscribe(request.nextUrl.searchParams.get("token") ?? "");
  return new NextResponse(null, { status: 200 });
}
