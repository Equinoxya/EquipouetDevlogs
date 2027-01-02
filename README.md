# Equipouet Devlog

Le carnet de bord de **Gortash Romance**, un mod Baldur's Gate 3 qui fait d'Enver Gortash une vraie option de romance.

On y suit l'avancée du mod : l'écriture, le script, les bugs et les petites victoires. Chaque article peut être envoyé par mail aux abonnés et partagé sur Bluesky. Le site propose aussi des guides, des commentaires, des likes, un bouton de partage, un flux RSS et un bouton Ko-fi.

## Articles publiés

| Date | Article |
|---|---|
| 29 novembre 2026 | Romancing the Tyrant: the devlog begins |
| 1er décembre 2026 | About Gortash's Appearance |
| 1er décembre 2026 | Your questions about the Gortash romance mod |
| 2 décembre 2026 | Enver Gortash: the teaser #2 |
| 3 décembre 2026 | Gortash has work for you |
| 5 décembre 2026 | Today's bugs: mod.io ruined my day |
| 8 décembre 2026 | He won't die this time 🖤 |
| 11 décembre 2026 | He speaks, but it's not an AI 🖤 |

## Technologies

- **Next.js 16** et **React 19**, en TypeScript
- **Tailwind CSS 4**
- **Supabase** : base de données, authentification, stockage des images
- **Marked** pour les articles en Markdown
- **Resend** pour les mails aux abonnés
- **Bluesky** (`@atproto/api`) pour le partage automatique
- **Vercel** pour l'hébergement et les tâches planifiées

## Espace bêta testeurs

Espace privé sur `/beta`, géré depuis l'onglet **Beta** de l'admin. Détail complet : [specs/espace-beta.md](specs/espace-beta.md).

**Mise en place (une seule fois)**

1. Coller `supabase/schema.sql` dans Supabase > SQL Editor (le script peut être relancé sans risque).
2. Dans Supabase > Authentication, désactiver les inscriptions publiques et vérifier que les liens par mail expirent au bout de 3600 secondes.
3. Dans l'admin : publier une version avec son lien Google Drive, puis créer les invitations des testeurs.

Les mails des testeurs s'ajoutent et se retirent **à la main** dans le dossier Google Drive.

## Espace traducteurs

Espace privé sur `/translate`, géré depuis l'onglet **Translations** de l'admin. Détail complet : [specs/espace-traducteurs.md](specs/espace-traducteurs.md).

**Mise en place (une seule fois)** : relancer `supabase/schema.sql` dans Supabase > SQL Editor **avant** de mettre le code en ligne, car la connexion des bêta testeurs lit aussi la table des traducteurs. Ensuite, publier le fichier XML anglais et créer les invitations des traducteurs.

## Comptes et invitations

Personne ne peut s'inscrire sans invitation. Détail complet : [specs/comptes-invitation.md](specs/comptes-invitation.md).

1. Dans l'admin (**Beta > Testers** ou **Translations**), créer un lien d'invitation et le copier : il ne s'affiche qu'une fois, marche une fois et expire au bout de 7 jours.
2. L'envoyer en message privé. La personne crée son compte, confirme son mail, puis accepte l'accord de confidentialité.
3. Tout le monde se connecte ensuite sur `/login`, admin comprise, et arrive dans son espace.

Supabase hashe les mots de passe : ils ne sont ni lisibles ni enregistrés dans nos tables.

**Mise en place** : relancer `supabase/schema.sql` dans Supabase > SQL Editor **avant** de mettre le code en ligne, et garder les inscriptions publiques désactivées dans Supabase > Authentication.

## Accord de confidentialité

Les testeurs et les traducteurs acceptent un texte avant d'accéder à leur espace. L'admin affiche qui a accepté, et quand. Détail complet : [specs/accord-confidentialite.md](specs/accord-confidentialite.md).

- **Mise en place** : relancer `supabase/schema.sql` dans Supabase > SQL Editor **avant** de mettre le code en ligne, sinon les deux espaces ne s'ouvrent plus.
- **Changer un texte** : modifier `src/lib/agreements.ts` et augmenter son numéro `version`. Tout le monde devra l'accepter à nouveau.

## Tests

Les tests fonctionnels couvrent les comptes et les espaces bêta et traducteurs. Ils tournent sur un Supabase **local** (Docker nécessaire) et vident leurs tables. Aucun vrai mail n'est envoyé.

1. `npx supabase init`, augmenter `sign_in_sign_ups` et `token_verifications` (3000) dans la configuration créée, car les tests se connectent souvent. Puis `npx supabase start`, et coller `supabase/schema.sql` dans le Studio local.
2. Renseigner `TEST_SUPABASE_PUBLISHABLE_KEY` et `TEST_SUPABASE_SECRET_KEY` avec les clés affichées (et `TEST_SUPABASE_URL` si l'adresse n'est pas `http://localhost:54321`).
3. `npx playwright install chromium`, puis `npm test`.
