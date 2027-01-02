import "server-only";
import type { Agreed } from "@/lib/agreements";
import { createAdminClient } from "@/lib/supabase/admin";
import { SCREENSHOT_BUCKET, type BugStatus, type Severity } from "@/lib/beta-labels";

// Reads for the beta space. The secret key bypasses RLS: call requireTester() or requireAdmin() first.

export type BetaVersion = { id: string; number: string; notes: string; drive_url: string; created_at: string };
export type Tester = { user_id: string; email: string; pseudo: string; network: string | null; active: boolean; created_at: string } & Agreed;
export type BetaBug = {
  id: string;
  title: string;
  description: string;
  severity: Severity;
  status: BugStatus;
  reply: string | null;
  created_at: string;
  pseudo: string;
  version: string;
  screenshotUrl: string | null;
};

const SCREENSHOT_URL_SECONDS = 60 * 60;
const MAX_BUGS = 500;

// Newest first: the first one is the current version.
export async function getVersions(): Promise<BetaVersion[]> {
  const { data, error } = await createAdminClient()
    .from("beta_versions")
    .select("id, number, notes, drive_url, created_at")
    .order("created_at", { ascending: false });
  if (error) throw new Error(error.message);
  return data;
}

export async function getTesters(): Promise<Tester[]> {
  const { data, error } = await createAdminClient()
    .from("testers")
    .select("user_id, email, pseudo, network, active, created_at, agreement_version, agreed_at")
    .order("created_at");
  if (error) throw new Error(error.message);
  return data;
}

type BugRow = Omit<BetaBug, "pseudo" | "version" | "screenshotUrl"> & {
  screenshot_path: string | null;
  testers: { pseudo: string } | null;
  beta_versions: { number: string };
};

// Everyone's bugs, newest first, without any email address.
export async function getBugs(status?: BugStatus): Promise<BetaBug[]> {
  const admin = createAdminClient();
  let query = admin
    .from("beta_bugs")
    .select(
      "id, title, description, severity, status, reply, created_at, screenshot_path, testers(pseudo), beta_versions(number)",
    )
    .order("created_at", { ascending: false })
    .limit(MAX_BUGS);
  if (status) query = query.eq("status", status);
  const { data, error } = await query;
  if (error) throw new Error(error.message);
  const rows = data as unknown as BugRow[];

  const paths = rows.flatMap((b) => b.screenshot_path ?? []);
  const urls = new Map<string, string>();
  if (paths.length) {
    const { data: signed, error: signError } = await admin.storage
      .from(SCREENSHOT_BUCKET)
      .createSignedUrls(paths, SCREENSHOT_URL_SECONDS);
    if (signError) console.error("getBugs: screenshots", signError.message);
    for (const s of signed ?? []) if (s.path && s.signedUrl) urls.set(s.path, s.signedUrl);
  }

  return rows.map(({ testers, beta_versions, screenshot_path, ...bug }) => ({
    ...bug,
    pseudo: testers?.pseudo ?? "Former tester",
    version: beta_versions.number,
    screenshotUrl: (screenshot_path && urls.get(screenshot_path)) || null,
  }));
}
