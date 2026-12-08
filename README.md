# Equipouet Devlog

Next.js 16 + Supabase + Resend + Bluesky, déployable sur Vercel.

## Ce qui est en place

| Étape du plan | Où |
|---|---|
| Accueil (toi + projets) | `src/app/page.tsx`, contenu dans `src/content/site.ts` |
| Devlog : liste + page par post (Markdown) | `src/app/devlog/` |
| Admin protégé (Supabase Auth) | `/login`, `/equipouet`, `src/proxy.ts`, `src/lib/auth.ts` |
| Bouton Ko-fi | `src/components/KofiButton.tsx` (variable `NEXT_PUBLIC_KOFI_ID`) |
| Abonnés : formulaire, double opt-in, désabonnement en un clic | `src/components/SubscribeForm.tsx`, `src/app/abonnement/` |
| Case « envoyer par mail » à la publication (Resend) | `src/app/equipouet/(admin)/actions.ts`, `src/lib/email.ts` |
| Partage auto sur Bluesky (avec carte de lien) | `src/lib/bluesky.ts` |
| Flux RSS (bonus) | `/rss.xml` |

Pas encore fait : Instagram (story à image générée), Ollama pour les accroches, Stripe.

## Mise en route

1. **Supabase** : crée un projet, puis colle `supabase/schema.sql` dans *SQL Editor* et exécute-le.
2. Dans *Authentication > Sign In / Providers*, **désactive les inscriptions** (« Allow new users to sign up »), puis crée ton compte dans *Authentication > Users > Add user*.
3. Donne-toi le rôle admin (SQL Editor) :
   ```sql
   update auth.users set raw_app_meta_data = raw_app_meta_data || '{"role":"admin"}'
   where email = 'ton@email.fr';
   ```
4. **Resend** : vérifie ton domaine d'envoi, crée une clé API.
5. **Bluesky** : *Paramètres > Confidentialité et sécurité > Mots de passe d'application*.
6. Copie `.env.example` en `.env.local` et remplis-le.
7. `npm run dev` → http://localhost:3000, admin sur http://localhost:3000/equipouet/login.

## Déploiement Vercel

`npm i -g vercel`, puis `vercel` à la racine, ajoute les mêmes variables (`vercel env add …`) avec `NEXT_PUBLIC_SITE_URL` = ton domaine, puis `vercel --prod`.

## Notes

- Les posts publics sont mis en cache (`"use cache"` + tag `posts`) et rafraîchis à chaque enregistrement dans l'admin.
- Le Markdown est rendu sans filtrage : seul l'admin écrit les posts.
- Les mails partent au moment où tu cliques sur Publier ; au-delà de quelques milliers d'abonnés, passer par une file d'attente (Vercel Queues).
- Chaque post n'est envoyé par mail et partagé sur Bluesky qu'une fois (`emailed_at`, `bluesky_posted_at`).
