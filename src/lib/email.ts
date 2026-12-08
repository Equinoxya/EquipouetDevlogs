import "server-only";
import { Resend } from "resend";
import { renderMarkdown } from "@/lib/markdown";
import { createAdminClient } from "@/lib/supabase/admin";
import { postPath, siteUrl } from "@/lib/posts";
import type { Post } from "@/lib/types";

function resend() {
  const key = process.env.RESEND_API_KEY;
  if (!key) throw new Error("RESEND_API_KEY is missing");
  return new Resend(key);
}

const from = () => process.env.EMAIL_FROM ?? "Devlog <onboarding@resend.dev>";

const escape = (s: string) =>
  s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]!);

function layout(body: string, unsubscribeUrl?: string) {
  return `<!doctype html><html><body style="font-family:system-ui,sans-serif;max-width:600px;margin:auto;padding:24px;color:#18181b;line-height:1.6">
${body}
${unsubscribeUrl ? `<hr style="margin-top:32px;border:none;border-top:1px solid #e4e4e7"><p style="font-size:12px;color:#71717a"><a href="${unsubscribeUrl}" style="color:#71717a">Unsubscribe</a></p>` : ""}
</body></html>`;
}

export async function sendConfirmationEmail(email: string, token: string) {
  const url = `${siteUrl()}/subscribe/confirm?token=${token}`;
  const { error } = await resend().emails.send({
    from: from(),
    to: email,
    subject: "Confirm your subscription to the devlog",
    html: layout(
      `<h1 style="font-size:20px">Almost done!</h1>
       <p>Click below to get new devlog posts by email.</p>
       <p><a href="${url}" style="display:inline-block;background:#18181b;color:#fff;padding:10px 18px;border-radius:6px;text-decoration:none">Confirm</a></p>
       <p style="font-size:13px;color:#71717a">If you didn't ask for this, just ignore this email.</p>`,
    ),
  });
  if (error) throw new Error(error.message);
}

type PendingComment = { author_name: string; body: string; posts: { title: string } | null };

// Digest to the site owner: comments posted since the last email.
export async function sendCommentsDigest(to: string, comments: PendingComment[]) {
  const n = comments.length;
  const items = comments
    .slice(0, 20)
    .map((c) => {
      const preview = c.body.length > 200 ? `${c.body.slice(0, 200)}…` : c.body;
      return `<li style="margin-bottom:12px"><strong>${escape(c.author_name)}</strong>${
        c.posts ? ` on <em>${escape(c.posts.title)}</em>` : ""
      }<br><span style="color:#52525b">${escape(preview)}</span></li>`;
    })
    .join("");
  const more = n > 20 ? `<p style="color:#71717a">…and ${n - 20} more.</p>` : "";

  const { error } = await resend().emails.send({
    from: from(),
    to,
    subject: `${n} new comment${n > 1 ? "s" : ""} on the devlog`,
    html: layout(
      `<h1 style="font-size:20px">${n} new comment${n > 1 ? "s" : ""}</h1>
       <ul style="padding-left:18px">${items}</ul>${more}
       <p><a href="${siteUrl()}/equipouet/comments" style="display:inline-block;background:#18181b;color:#fff;padding:10px 18px;border-radius:6px;text-decoration:none">Manage comments</a></p>`,
    ),
  });
  if (error) throw new Error(error.message);
}

// Sends the post to all confirmed subscribers, in batches of 100 (Resend batch limit).
export async function sendPostToSubscribers(post: Post) {
  const admin = createAdminClient();
  const { data: abonnes, error } = await admin
    .from("abonnes")
    .select("email, token")
    .eq("confirme", true);
  if (error) throw new Error(error.message);
  if (!abonnes?.length) return 0;

  const postUrl = `${siteUrl()}${postPath(post)}`;
  const { html } = renderMarkdown(post.content);
  const client = resend();

  for (let i = 0; i < abonnes.length; i += 100) {
    const chunk = abonnes.slice(i, i + 100);
    const { error: batchError } = await client.batch.send(
      chunk.map((a) => {
        const unsub = `${siteUrl()}/subscribe/unsubscribe?token=${a.token}`;
        return {
          from: from(),
          to: a.email,
          subject: post.title,
          headers: {
            "List-Unsubscribe": `<${unsub}>`,
            "List-Unsubscribe-Post": "List-Unsubscribe=One-Click",
          },
          html: layout(
            `<h1 style="font-size:24px">${escape(post.title)}</h1>
             ${post.cover_url ? `<img src="${post.cover_url}" alt="" style="max-width:100%;border-radius:8px">` : ""}
             ${html}
             <p><a href="${postUrl}">Read on the site →</a></p>`,
            unsub,
          ),
        };
      }),
    );
    if (batchError) throw new Error(batchError.message);
  }
  return abonnes.length;
}
