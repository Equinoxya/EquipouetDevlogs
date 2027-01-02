import { NextResponse } from "next/server";
import { requireTranslator } from "@/lib/auth";
import { isUuid } from "@/lib/form";
import { downloadUrl } from "@/lib/translate";

// Downloads the English texts, or a file of the translator's own language.
export async function GET(_request: Request, { params }: RouteContext<"/translate/files/[kind]/[id]">) {
  const { translator } = await requireTranslator();
  const { kind, id } = await params;
  const url = isUuid(id) && (await downloadUrl(kind, id, translator.languages.id));
  return url ? NextResponse.redirect(url) : new NextResponse("File not found.", { status: 404 });
}
