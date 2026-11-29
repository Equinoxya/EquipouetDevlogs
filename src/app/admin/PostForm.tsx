"use client";

import { useActionState, useState } from "react";
import { savePost, deletePost, type SaveState } from "./actions";
import type { Post } from "@/lib/types";

const input = "w-full rounded-lg border border-border bg-transparent px-3 py-2";

export function PostForm({ post, initialMessage }: { post?: Post; initialMessage?: string }) {
  const [state, action, pending] = useActionState<SaveState, FormData>(savePost, {
    messages: initialMessage ? [initialMessage] : [],
  });
  const [published, setPublished] = useState(post?.published ?? false);

  return (
    <div className="space-y-6">
      <form action={action} className="space-y-4" onSubmit={(e) => {
        const intent = (e.nativeEvent as SubmitEvent).submitter?.getAttribute("value");
        if (intent === "publish") setPublished(true);
        if (intent === "unpublish") setPublished(false);
      }}>
        {post && <input type="hidden" name="id" value={post.id} />}

        <label className="block space-y-1">
          <span className="text-sm font-medium">Titre</span>
          <input name="title" required defaultValue={post?.title} className={input} />
        </label>
        <label className="block space-y-1">
          <span className="text-sm font-medium">Slug (URL) <span className="text-muted">— vide = généré depuis le titre</span></span>
          <input name="slug" defaultValue={post?.slug} className={input} />
        </label>
        <label className="block space-y-1">
          <span className="text-sm font-medium">Accroche (résumé affiché dans la liste)</span>
          <textarea name="excerpt" rows={2} defaultValue={post?.excerpt} className={input} />
        </label>
        <label className="block space-y-1">
          <span className="text-sm font-medium">Image de couverture (URL)</span>
          <input name="cover_url" type="url" defaultValue={post?.cover_url ?? ""} className={input} />
        </label>
        <label className="block space-y-1">
          <span className="text-sm font-medium">Contenu (Markdown)</span>
          <textarea name="content" rows={20} defaultValue={post?.content} className={`${input} font-mono text-sm`} />
        </label>

        <fieldset className="space-y-3 rounded-xl border border-border p-4">
          <legend className="px-1 text-sm font-medium">À la publication</legend>
          <label className="flex items-center gap-2">
            <input type="checkbox" name="send_email" disabled={!!post?.emailed_at} />
            <span>Envoyer par mail aux abonnés {post?.emailed_at && <em className="text-muted">(déjà envoyé)</em>}</span>
          </label>
          <label className="flex items-center gap-2">
            <input type="checkbox" name="share_bluesky" defaultChecked={!post?.bluesky_posted_at} disabled={!!post?.bluesky_posted_at} />
            <span>Partager sur Bluesky {post?.bluesky_posted_at && <em className="text-muted">(déjà partagé)</em>}</span>
          </label>
          {!post?.bluesky_posted_at && (
            <input name="accroche" placeholder="Texte du post Bluesky (optionnel)" maxLength={250} className={input} />
          )}
        </fieldset>

        <div className="flex flex-wrap gap-3">
          <button name="intent" value="draft" disabled={pending}
            className="rounded-lg border border-border px-4 py-2 disabled:opacity-50">
            {published ? "Enregistrer" : "Enregistrer le brouillon"}
          </button>
          {!published ? (
            <button name="intent" value="publish" disabled={pending}
              className="rounded-lg bg-accent px-4 py-2 font-medium text-white disabled:opacity-50">
              Publier
            </button>
          ) : (
            <>
              <button name="intent" value="publish" disabled={pending}
                className="rounded-lg bg-accent px-4 py-2 font-medium text-white disabled:opacity-50">
                Enregistrer + envoyer/partager
              </button>
              <button name="intent" value="unpublish" disabled={pending}
                className="rounded-lg border border-border px-4 py-2 disabled:opacity-50">
                Dépublier
              </button>
            </>
          )}
          {post?.published && (
            <a href={`/devlog/${post.slug}`} target="_blank" className="self-center text-sm underline">Voir le post</a>
          )}
        </div>

        {pending && <p className="text-sm text-muted">En cours…</p>}
        {state.messages.length > 0 && (
          <ul className="rounded-lg bg-border/50 px-4 py-3 text-sm">
            {state.messages.map((m) => <li key={m}>{m}</li>)}
          </ul>
        )}
      </form>

      {post && (
        <form action={deletePost} onSubmit={(e) => { if (!confirm("Supprimer définitivement ce post ?")) e.preventDefault(); }}>
          <input type="hidden" name="id" value={post.id} />
          <button className="text-sm text-red-600 underline">Supprimer le post</button>
        </form>
      )}
    </div>
  );
}
