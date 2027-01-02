import "server-only";
import { randomBytes } from "node:crypto";
import { sha256 } from "@/lib/accounts";
import type { Space } from "@/lib/agreements";
import { siteUrl } from "@/lib/posts";
import { createAdminClient } from "@/lib/supabase/admin";

// Invitation links. Only a hash is saved: the link can't be shown again.

export type Invitation = { id: string; space: Space; note: string; expires_at: string };

const KEPT_MS = 30 * 24 * 60 * 60 * 1000;

const pending = () =>
  createAdminClient()
    .from("invitations")
    .select("id, space, note, expires_at")
    .is("used_at", null)
    .gt("expires_at", new Date().toISOString());

export async function getPendingInvitations(space: Space): Promise<Invitation[]> {
  const { data, error } = await pending().eq("space", space).order("created_at", { ascending: false });
  if (error) throw new Error(error.message);
  return data as Invitation[];
}

export async function findInvitation(token: string): Promise<Invitation | null> {
  const { data, error } = await pending().eq("token_hash", sha256(token)).maybeSingle();
  if (error) throw new Error(error.message);
  return data as Invitation | null;
}

export async function newInvitation(space: Space, note: string): Promise<string> {
  const admin = createAdminClient();
  const token = randomBytes(32).toString("base64url");
  const { error } = await admin.from("invitations").insert({ token_hash: sha256(token), space, note });
  if (error) throw new Error(error.message);
  // Old ones are of no use, and their note can name someone.
  const { error: cleanError } = await admin.from("invitations").delete().lt("expires_at", new Date(Date.now() - KEPT_MS).toISOString());
  if (cleanError) console.error("newInvitation", cleanError.message);
  return `${siteUrl()}/join/${token}`;
}
