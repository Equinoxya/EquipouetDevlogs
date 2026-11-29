import { NextResponse, type NextRequest } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";

const UUID = /^[0-9a-f-]{36}$/i;

async function unsubscribe(token: string) {
  if (!UUID.test(token)) return false;
  const { data } = await createAdminClient().from("abonnes").delete().eq("token", token).select("id");
  return !!data?.length;
}

// Link clicked in the email
export async function GET(request: NextRequest) {
  const ok = await unsubscribe(request.nextUrl.searchParams.get("token") ?? "");
  return NextResponse.redirect(
    new URL(`/subscribe?status=${ok ? "unsubscribed" : "invalid"}`, request.url),
  );
}

// One-click unsubscribe (List-Unsubscribe-Post header, Gmail/Apple Mail)
export async function POST(request: NextRequest) {
  await unsubscribe(request.nextUrl.searchParams.get("token") ?? "");
  return new NextResponse(null, { status: 200 });
}
