import "server-only";
import type { Agreed } from "@/lib/agreements";
import { createAdminClient } from "@/lib/supabase/admin";
import { slugify } from "@/lib/slugify";
import { TRANSLATIONS_BUCKET, XML_MAX_BYTES, XML_TYPE, type LanguageStatus } from "@/lib/translate-labels";

// Data of the translator space. The secret key bypasses RLS: call requireTranslator() or requireAdmin() first.

export type SourceVersion = { id: string; number: string; notes: string; created_at: string };
export type TranslationFile = { id: string; created_at: string; pseudo: string; version: string; versionId: string };
export type Language = { id: string; name: string; status: LanguageStatus };
export type Translator = {
  user_id: string;
  email: string;
  pseudo: string;
  network: string | null;
  active: boolean;
  created_at: string;
  languages: { id: string; name: string };
} & Agreed;

const DOWNLOAD_URL_SECONDS = 60;
const PATH = /^(source|translation)\/[0-9a-f-]{36}\.xml$/;

// Newest first: the first one is the current version.
export async function getSourceVersions(): Promise<SourceVersion[]> {
  const { data, error } = await createAdminClient()
    .from("source_versions")
    .select("id, number, notes, created_at")
    .order("created_at", { ascending: false });
  if (error) throw new Error(error.message);
  return data;
}

// Files of one language, newest first.
export async function getTranslationFiles(languageId: string): Promise<TranslationFile[]> {
  const { data, error } = await createAdminClient()
    .from("translation_files")
    .select("id, created_at, translators(pseudo), source_versions(id, number)")
    .eq("language_id", languageId)
    .order("created_at", { ascending: false });
  if (error) throw new Error(error.message);
  const rows = data as unknown as {
    id: string;
    created_at: string;
    translators: { pseudo: string } | null;
    source_versions: { id: string; number: string };
  }[];
  return rows.map((f) => ({
    id: f.id,
    created_at: f.created_at,
    pseudo: f.translators?.pseudo ?? "Former translator",
    version: f.source_versions.number,
    versionId: f.source_versions.id,
  }));
}

export async function getLanguages(): Promise<Language[]> {
  const { data, error } = await createAdminClient().from("languages").select("id, name, status").order("name");
  if (error) throw new Error(error.message);
  return data as Language[];
}

export async function getTranslators(): Promise<Translator[]> {
  const { data, error } = await createAdminClient()
    .from("translators")
    .select("user_id, email, pseudo, network, active, created_at, agreement_version, agreed_at, languages(id, name)")
    .order("created_at");
  if (error) throw new Error(error.message);
  return data as unknown as Translator[];
}

export type Upload = { path: string; token: string };

// One-time permission to upload a single file to the private bucket.
export async function createXmlUpload(kind: "source" | "translation"): Promise<Upload | null> {
  const path = `${kind}/${crypto.randomUUID()}.xml`;
  const { data, error } = await createAdminClient().storage.from(TRANSLATIONS_BUCKET).createSignedUploadUrl(path);
  if (error) {
    console.error("createXmlUpload", error.message);
    return null;
  }
  return { path, token: data.token };
}

// The browser uploads straight to storage: check what really arrived.
export async function isUploaded(kind: "source" | "translation", path: string): Promise<boolean> {
  if (!PATH.test(path) || !path.startsWith(`${kind}/`)) return false;
  const { data, error } = await createAdminClient().storage.from(TRANSLATIONS_BUCKET).info(path);
  if (error) return false;
  return !!data.size && data.size <= XML_MAX_BYTES && !!data.contentType?.startsWith(XML_TYPE);
}

// Temporary download link, or null if the file doesn't exist (or belongs to another language).
export async function downloadUrl(kind: string, id: string, languageId?: string): Promise<string | null> {
  const admin = createAdminClient();
  let file: { path: string; name: string };
  if (kind === "source") {
    const { data } = await admin.from("source_versions").select("number, file_path").eq("id", id).maybeSingle();
    if (!data) return null;
    file = { path: data.file_path, name: `english-${slugify(data.number)}` };
  } else if (kind === "translation") {
    let query = admin.from("translation_files").select("file_path, created_at, languages(name), source_versions(number)").eq("id", id);
    if (languageId) query = query.eq("language_id", languageId);
    const { data } = await query.maybeSingle();
    if (!data) return null;
    const row = data as unknown as {
      file_path: string;
      created_at: string;
      languages: { name: string };
      source_versions: { number: string };
    };
    const language = slugify(row.languages.name) || "translation";
    file = { path: row.file_path, name: `${language}-${slugify(row.source_versions.number)}-${row.created_at.slice(0, 10)}` };
  } else {
    return null;
  }
  const { data, error } = await admin.storage
    .from(TRANSLATIONS_BUCKET)
    .createSignedUrl(file.path, DOWNLOAD_URL_SECONDS, { download: `gortash-romance-${file.name}.xml` });
  if (error) console.error("downloadUrl", error.message);
  return data?.signedUrl ?? null;
}
