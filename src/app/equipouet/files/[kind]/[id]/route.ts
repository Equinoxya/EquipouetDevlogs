import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth";
import { isUuid } from "@/lib/form";
import { downloadUrl } from "@/lib/translate";

export async function GET(_request: Request, { params }: RouteContext<"/equipouet/files/[kind]/[id]">) {
  await requireAdmin();
  const { kind, id } = await params;
  const url = isUuid(id) && (await downloadUrl(kind, id));
  return url ? NextResponse.redirect(url) : new NextResponse("File not found.", { status: 404 });
}
