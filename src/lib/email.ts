import "server-only";
import { Resend } from "resend";
import { renderMarkdown } from "@/lib/markdown";
import { createAdminClient } from "@/lib/supabase/admin";
import { postPath, siteUrl } from "@/lib/posts";
import type { Post } from "@/lib/types";
import { SEVERITIES, type Severity } from "@/lib/beta-labels";
import { site } from "@/content/site";

function resend() {
  const key = process.env.RESEND_API_KEY;
  if (!key) throw new Error("RESEND_API_KEY is missing");
  return new Resend(key);
}

const from = () => process.env.EMAIL_FROM ?? "Devlog <onboarding@resend.dev>";

const escape = (s: string) =>
  s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]!);

// Site colors (see globals.css). Emails need inline styles: most clients ignore <style>.
const C = {
  bg: "#0e0c0a",
  card: "#18140f",
  card2: "#211b14",
  text: "#ece2cc",
  muted: "#a5998a",
  border: "#3b3125",
  gold: "#c8a25a",
  goldBright: "#e6c784",
  onGold: "#17110a",
  crimson: "#8f2c25",
};
const DISPLAY = "Cinzel, Georgia, 'Times New Roman', serif";
const BODY = "'Alegreya Sans', 'Segoe UI', Helvetica, Arial, sans-serif";

const h1 = (text: string) =>
  `<h1 style="margin:0 0 16px;font-family:${DISPLAY};font-size:24px;line-height:1.3;font-weight:700;letter-spacing:0.03em;color:${C.goldBright}">${text}</h1>`;

const button = (href: string, label: string) =>
  `<table role="presentation" cellpadding="0" cellspacing="0" style="margin:24px 0 8px"><tr><td style="background:${C.gold};border-radius:3px">
<a href="${escape(href)}" style="display:inline-block;padding:12px 24px;font-family:${DISPLAY};font-size:13px;font-weight:700;letter-spacing:0.12em;text-transform:uppercase;color:${C.onGold};text-decoration:none">${label}</a>
</td></tr></table>`;

// Inline styles for the HTML produced by renderMarkdown.
const CALLOUT: Record<string, [string, string, string]> = {
  tip: ["rgba(200,162,90,0.5)", "rgba(200,162,90,0.07)", C.goldBright],
  warning: ["rgba(196,72,60,0.6)", "rgba(143,44,37,0.15)", "#e98a80"],
  note: ["rgba(120,150,170,0.5)", "rgba(120,150,170,0.08)", "#a9c3d4"],
};
const TAG_STYLES: Record<string, string> = {
  h2: `margin:32px 0 12px;font-family:${DISPLAY};font-size:20px;line-height:1.3;font-weight:700;color:${C.goldBright}`,
  h3: `margin:24px 0 10px;font-family:${DISPLAY};font-size:17px;line-height:1.3;font-weight:700;color:${C.text}`,
  h4: `margin:20px 0 8px;font-size:16px;font-weight:700;color:${C.text}`,
  p: "margin:0 0 16px",
  a: `color:${C.goldBright};text-decoration:underline`,
  img: `display:block;max-width:100%;height:auto;margin:20px 0;border:1px solid ${C.border};border-radius:3px`,
  ul: "margin:0 0 16px;padding-left:22px",
  ol: "margin:0 0 16px;padding-left:22px",
  li: "margin:0 0 6px",
  blockquote: `margin:0 0 16px;padding:4px 0 4px 16px;border-left:3px solid ${C.gold};color:${C.muted};font-style:italic`,
  pre: `margin:0 0 16px;padding:14px;background:${C.bg};border:1px solid ${C.border};border-radius:3px;overflow-x:auto;font-size:13px;line-height:1.5`,
  code: `font-family:Menlo,Consolas,monospace;font-size:0.9em;background:${C.bg};color:${C.goldBright};padding:1px 4px;border-radius:2px`,
  hr: `border:none;border-top:1px solid ${C.border};margin:28px 0`,
  strong: `color:${C.text}`,
};

// Emails need absolute image URLs.
const absolute = (src: string) => (src.startsWith("/") ? `${siteUrl()}${src}` : src);

function styleContent(html: string) {
  return html
    .replace(/<img([^>]*?)\ssrc="(\/[^"]*)"/g, (_, before: string, src: string) => `<img${before} src="${absolute(src)}"`)
    .replace(/<pre><code([^>]*)>/g, `<pre style="${TAG_STYLES.pre}"><code$1 style="font-family:Menlo,Consolas,monospace;color:${C.goldBright}">`)
    .replace(/<div class="callout callout-(tip|warning|note)">/g, (_, k: string) => {
      const [border, bg] = CALLOUT[k];
      return `<div style="margin:0 0 16px;padding:14px 18px;border:1px solid ${border};border-left-width:3px;border-radius:3px;background:${bg}">`;
    })
    .replace(/<p class="callout-title">([^<]*)<\/p>/g, (_, title: string) => {
      const k = title.toLowerCase();
      const color = (CALLOUT[k] ?? CALLOUT.note)[2];
      return `<p style="margin:0 0 8px;font-family:${DISPLAY};font-size:13px;font-weight:700;letter-spacing:0.1em;text-transform:uppercase;color:${color}">${title}</p>`;
    })
    .replace(/<(h2|h3|h4|p|a|img|ul|ol|li|blockquote|pre|code|hr|strong)(\s[^>]*?)?(\/?)>/g, (m, tag: string, attrs = "", slash: string) =>
      /\sstyle=/.test(attrs) ? m : `<${tag}${attrs} style="${TAG_STYLES[tag]}"${slash}>`,
    );
}

function layout(body: string, opts: { preheader?: string; unsubscribeUrl?: string } = {}) {
  const url = siteUrl();
  const links = site.links
    .map((l) => `<a href="${l.href}" style="color:${C.muted};text-decoration:none">${escape(l.label)}</a>`)
    .join(`<span style="color:${C.border}">&nbsp;&nbsp;·&nbsp;&nbsp;</span>`);
  const avatar = site.avatar ? (site.avatar.startsWith("http") ? site.avatar : `${url}${site.avatar}`) : null;

  return `<!doctype html>
<html lang="en"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="color-scheme" content="dark"><meta name="supported-color-schemes" content="dark">
<link href="https://fonts.googleapis.com/css2?family=Cinzel:wght@700&family=Alegreya+Sans:ital,wght@0,400;0,700;1,400&display=swap" rel="stylesheet">
</head>
<body style="margin:0;padding:0;background:${C.bg}">
${opts.preheader ? `<div style="display:none;max-height:0;overflow:hidden;opacity:0">${escape(opts.preheader)}</div>` : ""}
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:${C.bg}"><tr><td align="center" style="padding:32px 12px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:600px">
  <tr><td align="center" style="padding:0 0 20px">
    <a href="${url}" style="text-decoration:none">
      ${avatar ? `<img src="${avatar}" width="56" height="56" alt="" style="display:block;margin:0 auto 12px;width:56px;height:56px;border-radius:50%;border:2px solid ${C.gold}">` : ""}
      <span style="font-family:${DISPLAY};font-size:18px;font-weight:700;letter-spacing:0.18em;text-transform:uppercase;color:${C.goldBright}">${escape(site.name)}</span>
    </a>
    <div style="margin-top:4px;font-family:${BODY};font-size:13px;font-style:italic;color:${C.muted}">${escape(site.tagline)}</div>
  </td></tr>
  <tr><td style="background:${C.card};border:1px solid ${C.border};border-top:3px solid ${C.gold};border-radius:3px;padding:36px 32px;font-family:${BODY};font-size:16px;line-height:1.65;color:${C.text}">
${body}
  </td></tr>
  <tr><td align="center" style="padding:24px 12px 0;font-family:${BODY};font-size:12px;line-height:1.6;color:${C.muted}">
    <div style="margin-bottom:8px">${links}</div>
    ${
      opts.unsubscribeUrl
        ? `<div>You're receiving this because you subscribed to the ${escape(site.name)} devlog.<br><a href="${opts.unsubscribeUrl}" style="color:${C.muted};text-decoration:underline">Unsubscribe</a></div>`
        : ""
    }
  </td></tr>
</table>
</td></tr></table>
</body></html>`;
}

// HTML builders, kept separate from sending so they can be previewed.
export function confirmationHtml(url: string) {
  return layout(
    `${h1("Almost done!")}
<p style="margin:0 0 16px">Thanks for subscribing to the ${escape(site.name)} devlog. Confirm your email address to get new posts in your inbox.</p>
${button(url, "Confirm my subscription")}
<p style="margin:16px 0 0;font-size:13px;color:${C.muted}">If you didn't ask for this, just ignore this email.</p>`,
    { preheader: "One click to confirm your subscription." },
  );
}

type PendingComment = { author_name: string; body: string; posts: { title: string } | null };

export function commentsDigestHtml(comments: PendingComment[]) {
  const n = comments.length;
  const label = `${n} new comment${n > 1 ? "s" : ""}`;
  const items = comments
    .slice(0, 20)
    .map((c) => {
      const preview = c.body.length > 200 ? `${c.body.slice(0, 200)}…` : c.body;
      return `<tr><td style="padding:14px 16px;background:${C.card2};border:1px solid ${C.border};border-left:3px solid ${C.gold};border-radius:3px">
<div style="font-weight:700;color:${C.text}">${escape(c.author_name)}${
        c.posts ? `<span style="font-weight:400;color:${C.muted}"> on </span><em style="color:${C.goldBright}">${escape(c.posts.title)}</em>` : ""
      }</div>
<div style="margin-top:4px;font-size:15px;color:${C.muted}">${escape(preview)}</div>
</td></tr><tr><td style="height:10px;line-height:10px;font-size:0">&nbsp;</td></tr>`;
    })
    .join("");
  const more = n > 20 ? `<p style="margin:4px 0 0;color:${C.muted}">…and ${n - 20} more.</p>` : "";
  return layout(
    `${h1(label)}
<table role="presentation" width="100%" cellpadding="0" cellspacing="0">${items}</table>${more}
${button(`${siteUrl()}/equipouet/comments`, "Manage comments")}`,
    { preheader: `${label} waiting for review.` },
  );
}

export function postHtml(post: Post, unsubscribeUrl?: string) {
  const postUrl = `${siteUrl()}${postPath(post)}`;
  const { html } = renderMarkdown(post.content);
  const intro = post.excerpt || html.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim().slice(0, 140);
  return layout(
    `${post.cover_url ? `<img src="${absolute(post.cover_url)}" alt="" style="display:block;width:100%;max-width:100%;height:auto;margin:0 0 24px;border:1px solid ${C.border};border-radius:3px">` : ""}
${h1(escape(post.title))}
<div style="height:1px;line-height:1px;font-size:0;margin:0 0 24px;background:${C.border}">&nbsp;</div>
${styleContent(html)}
${button(postUrl, "Read on the site")}`,
    { preheader: intro, unsubscribeUrl },
  );
}

export async function sendConfirmationEmail(email: string, token: string) {
  const { error } = await resend().emails.send({
    from: from(),
    to: email,
    subject: "Confirm your subscription to the devlog",
    html: confirmationHtml(`${siteUrl()}/subscribe/confirm?token=${token}`),
  });
  if (error) throw new Error(error.message);
}

// Digest to the site owner: comments posted since the last email.
export async function sendCommentsDigest(to: string, comments: PendingComment[]) {
  const n = comments.length;
  const { error } = await resend().emails.send({
    from: from(),
    to,
    subject: `${n} new comment${n > 1 ? "s" : ""} on the devlog`,
    html: commentsDigestHtml(comments),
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
          html: postHtml(post, unsub),
        };
      }),
    );
    if (batchError) throw new Error(batchError.message);
  }
  return abonnes.length;
}

// Beta tester space

// The button signs in directly, once and for one hour. After that, the sign-in page sends a new link.
const inviteHelp = () =>
  `<p style="margin:0 0 16px">No password needed: this button signs you in. It works once and expires in one hour. After that, get a new link with this email address on <a href="${siteUrl()}/login" style="color:${C.goldBright}">the sign-in page</a>.</p>`;

export function betaInviteHtml(pseudo: string, url: string) {
  return layout(
    `${h1("You're invited to the beta")}
<p style="margin:0 0 16px">Hi ${escape(pseudo)}, you can now test Gortash Romance before everyone else: download the mod, follow the scenes to test and report bugs.</p>
${inviteHelp()}
${button(url, "Open the beta space")}
<p style="margin:16px 0 0;font-size:13px;color:${C.muted}">The mod is on Google Drive: you need a Google account that ${escape(site.name)} has added to the folder.</p>`,
    { preheader: "Your access to the Gortash Romance beta." },
  );
}

export function loginHtml(url: string) {
  return layout(
    `${h1("Your sign-in link")}
<p style="margin:0 0 16px">Use this link to open your space. It works once and expires in one hour.</p>
${button(url, "Sign in")}
<p style="margin:16px 0 0;font-size:13px;color:${C.muted}">If you didn't ask for this, just ignore this email.</p>`,
    { preheader: "One click to sign in." },
  );
}

type BugAlert = {
  id: string;
  title: string;
  description: string;
  severity: Severity;
  pseudo: string;
  scene: string;
  version: string;
};

export function bugAlertHtml(bug: BugAlert) {
  const preview = bug.description.length > 500 ? `${bug.description.slice(0, 500)}…` : bug.description;
  const severity = SEVERITIES[bug.severity];
  const bugUrl = `${siteUrl()}/equipouet/beta/bugs#bug-${bug.id}`;
  return layout(
    `${h1(escape(bug.title))}
<p style="margin:0 0 16px;color:${C.muted}"><strong style="color:${C.goldBright}">${severity}</strong> · ${escape(bug.scene)} · version ${escape(bug.version)} · by ${escape(bug.pseudo)}</p>
<p style="margin:0 0 16px;white-space:pre-line">${escape(preview)}</p>
${button(bugUrl, "Open the bug")}`,
    { preheader: `${severity} bug reported by ${bug.pseudo}.` },
  );
}

async function send(to: string, subject: string, html: string) {
  const { error } = await resend().emails.send({ from: from(), to, subject, html });
  if (error) throw new Error(error.message);
}

export const sendBetaInvite = (email: string, pseudo: string, url: string) =>
  send(email, "You're invited to the Gortash Romance beta", betaInviteHtml(pseudo, url));

export const sendLogin = (email: string, url: string) =>
  send(email, "Your sign-in link", loginHtml(url));

export const sendBugAlert = (to: string, bug: BugAlert) =>
  send(to, `[${SEVERITIES[bug.severity]}] ${bug.title}`, bugAlertHtml(bug));

// Translator space

export function translatorInviteHtml(pseudo: string, language: string, url: string) {
  return layout(
    `${h1("You're invited to translate")}
<p style="margin:0 0 16px">Hi ${escape(pseudo)}, you can now translate Gortash Romance into <strong style="color:${C.goldBright}">${escape(language)}</strong>: download the English texts, send your file and share your progress.</p>
${inviteHelp()}
${button(url, "Open the translator space")}`,
    { preheader: "Your access to the Gortash Romance translations." },
  );
}

type TranslationAlert = { languageId: string; language: string; pseudo: string; version: string };

export function translationAlertHtml({ languageId, language, pseudo, version }: TranslationAlert) {
  const url = `${siteUrl()}/equipouet/translations#language-${languageId}`;
  return layout(
    `${h1(`New ${escape(language)} file`)}
<p style="margin:0 0 16px">${escape(pseudo)} sent a translation based on the English version ${escape(version)}.</p>
${button(url, "Open the translations")}`,
    { preheader: `${pseudo} sent a file.` },
  );
}

export const sendTranslatorInvite = (email: string, pseudo: string, language: string, url: string) =>
  send(email, "You're invited to translate Gortash Romance", translatorInviteHtml(pseudo, language, url));

export const sendTranslationAlert = (to: string, alert: TranslationAlert) =>
  send(to, `New ${alert.language} translation file`, translationAlertHtml(alert));
