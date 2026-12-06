import { Marked, type Tokens } from "marked";
import { slugify } from "@/lib/slugify";

const decode = (s: string) =>
  s.replace(/&(amp|lt|gt|quot|#39);/g, (_, e: string) => ({ amp: "&", lt: "<", gt: ">", quot: '"', "#39": "'" })[e]!);

export type TocItem = { id: string; text: string; depth: 2 | 3 };

const CALLOUTS: Record<string, string> = { TIP: "Tip", WARNING: "Warning", NOTE: "Note" };

// Renders post Markdown: anchors on h2/h3 (for the table of contents)
// and callouts written as "> [!TIP]", "> [!WARNING]" or "> [!NOTE]".
export function renderMarkdown(md: string): { html: string; toc: TocItem[] } {
  const toc: TocItem[] = [];
  const used = new Map<string, number>();

  const marked = new Marked({
    renderer: {
      heading({ tokens, depth, text }: Tokens.Heading) {
        const inner = this.parser.parseInline(tokens);
        if (depth !== 2 && depth !== 3) return `<h${depth}>${inner}</h${depth}>\n`;
        const base = slugify(text) || "section";
        const n = used.get(base) ?? 0;
        used.set(base, n + 1);
        const id = n ? `${base}-${n}` : base;
        toc.push({ id, text: decode(inner.replace(/<[^>]+>/g, "")), depth });
        return `<h${depth} id="${id}">${inner}</h${depth}>\n`;
      },
      blockquote({ tokens }: Tokens.Blockquote) {
        const body = this.parser.parse(tokens);
        const m = body.match(/^<p>\[!(TIP|WARNING|NOTE)\]\s*/);
        if (!m) return `<blockquote>\n${body}</blockquote>\n`;
        const kind = m[1];
        const rest = body.slice(m[0].length).replace(/^<\/p>\n?/, "");
        const content = rest.startsWith("<") || !rest ? rest : `<p>${rest}`;
        return `<div class="callout callout-${kind.toLowerCase()}"><p class="callout-title">${CALLOUTS[kind]}</p>\n${content}</div>\n`;
      },
    },
  });

  const html = marked.parse(md, { async: false });
  return { html, toc };
}

// Estimated reading time in minutes (about 220 words per minute).
export function readingTime(md: string) {
  const words = md.replace(/```[\s\S]*?```/g, " ").split(/\s+/).filter(Boolean).length;
  return Math.max(1, Math.round(words / 220));
}
