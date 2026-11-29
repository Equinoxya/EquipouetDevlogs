import "server-only";
import { Resend } from "resend";
import { marked } from "marked";
import { createAdminClient } from "@/lib/supabase/admin";
import { siteUrl } from "@/lib/posts";
import type { Post } from "@/lib/types";

function resend() {
  const key = process.env.RESEND_API_KEY;
  if (!key) throw new Error("RESEND_API_KEY manquant");
  return new Resend(key);
}

const from = () => process.env.EMAIL_FROM ?? "Devlog <onboarding@resend.dev>";

const escape = (s: string) =>
  s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]!);

function layout(body: string, unsubscribeUrl?: string) {
  return `<!doctype html><html><body style="font-family:system-ui,sans-serif;max-width:600px;margin:auto;padding:24px;color:#18181b;line-height:1.6">
${body}
${unsubscribeUrl ? `<hr style="margin-top:32px;border:none;border-top:1px solid #e4e4e7"><p style="font-size:12px;color:#71717a"><a href="${unsubscribeUrl}" style="color:#71717a">Se désabonner</a></p>` : ""}
</body></html>`;
}

export async function sendConfirmationEmail(email: string, token: string) {
  const url = `${siteUrl()}/abonnement/confirmer?token=${token}`;
  const { error } = await resend().emails.send({
    from: from(),
    to: email,
    subject: "Confirme ton abonnement au devlog",
    html: layout(
      `<h1 style="font-size:20px">Presque fini !</h1>
       <p>Clique ci-dessous pour recevoir les nouveaux posts du devlog par mail.</p>
       <p><a href="${url}" style="display:inline-block;background:#18181b;color:#fff;padding:10px 18px;border-radius:6px;text-decoration:none">Confirmer</a></p>
       <p style="font-size:13px;color:#71717a">Si tu n'as rien demandé, ignore ce mail.</p>`,
    ),
  });
  if (error) throw new Error(error.message);
}

// Envoie le post à tous les abonnés confirmés, par lots de 100 (limite Resend batch).
export async function sendPostToSubscribers(post: Post) {
  const admin = createAdminClient();
  const { data: abonnes, error } = await admin
    .from("abonnes")
    .select("email, token")
    .eq("confirme", true);
  if (error) throw new Error(error.message);
  if (!abonnes?.length) return 0;

  const postUrl = `${siteUrl()}/devlog/${post.slug}`;
  const html = await marked.parse(post.content);
  const client = resend();

  for (let i = 0; i < abonnes.length; i += 100) {
    const chunk = abonnes.slice(i, i + 100);
    const { error: batchError } = await client.batch.send(
      chunk.map((a) => {
        const unsub = `${siteUrl()}/abonnement/desabonner?token=${a.token}`;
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
             <p><a href="${postUrl}">Lire sur le site →</a></p>`,
            unsub,
          ),
        };
      }),
    );
    if (batchError) throw new Error(batchError.message);
  }
  return abonnes.length;
}
