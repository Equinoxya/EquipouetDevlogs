# Accord de confidentialité

Statut : à valider

## Objectif

Faire accepter des règles de confidentialité aux bêta testeurs et aux traducteurs de Gortash Romance avant qu'ils accèdent à leur espace.

L'interface est en anglais, comme le reste du site. Cette spec complète `specs/espace-beta.md` et `specs/espace-traducteurs.md`.

## Comportement attendu

1. Après connexion, une personne qui n'a pas accepté le texte actuel arrive sur la page d'accord de son espace : `/beta/agreement` ou `/translate/agreement`.
2. En haut de la page, un message explique le blocage : « You must accept this agreement to access the beta space. » (ou « the translator space »).
3. Elle lit le texte, coche la case et clique sur « Accept and continue ». Elle arrive dans son espace.
4. Aux visites suivantes, la page ne s'affiche plus, tant que le texte ne change pas.
5. Dans l'admin, chaque testeur et chaque traducteur affiche « Agreement accepted » avec la date, ou « Agreement not accepted ».

Sans accord, seule la déconnexion est possible. Les personnes déjà invitées doivent accepter aussi.

## Cas d'erreur et cas limites

| Cas | Comportement |
|---|---|
| Clic sur « Accept and continue » sans cocher la case | Message d'erreur : « You must tick the box to access this space. » Rien n'est enregistré |
| Ouverture directe d'une autre page de l'espace sans accord | Redirection vers la page d'accord |
| Envoi d'un bug ou d'un fichier, téléchargement ou changement d'état sans accord | Refusé, redirection vers la page d'accord |
| Texte modifié par Equi | Tout le monde doit accepter à nouveau dès la page ou l'action suivante |
| Texte modifié pendant la lecture | L'ancien accord est refusé, un message demande de recharger la page pour lire le nouveau texte |
| Personne testeuse et traductrice | Un accord par espace ; accepter l'un n'ouvre pas l'autre |
| Accord déjà donné et page d'accord rouverte | Redirection vers l'espace |
| Accès retiré puis rendu | L'accord reste valable si le texte n'a pas changé |
| Personne supprimée puis réinvitée | Elle doit accepter à nouveau |
| Enregistrement impossible | Message d'erreur, possibilité de réessayer, l'espace reste bloqué |
| Personne non connectée ou sans accès | Redirection vers `/login`, comme aujourd'hui |
| Double clic | Un seul accord enregistré |

## Textes

### Bêta testeurs

> **Gortash Romance: beta confidentiality agreement**
>
> Thank you for helping test the mod! Before you start, please agree to these rules.
>
> 1. **Keep the files private.** Don't share, upload or repost the mod, its files or the download link.
> 2. **Keep the content secret.** Don't post or stream screenshots, videos, dialogue or story details, and don't describe them to others, without Equipouet's written permission.
> 3. **Keep your access personal.** Don't share your sign-in links or let anyone else use your account.
> 4. **Respect the other testers.** Don't share their nicknames, bug reports or screenshots.
> 5. **Don't reuse the work.** Don't copy or modify the mod's content, or use it in another project.
> 6. **Report leaks.** If you share something by mistake or see a leak, tell Equipouet quickly.
>
> **How long:** rules 1 and 2 end for everything included in the public release, once it is out. Anything not released stays private. The other rules continue, even if you leave the beta.
>
> **If you break these rules,** your access can be removed.
>
> **Leaving:** you can stop at any time. Please delete your copy of the beta files when you do.
>
> ☐ I have read these rules and I agree to follow them.

### Traducteurs

> **Gortash Romance: translator confidentiality agreement**
>
> Thank you for helping translate the mod! Before you start, please agree to these rules.
>
> 1. **Keep the files private.** Don't share, upload or repost the English texts or the translation files.
> 2. **Keep the content secret.** Don't post or stream dialogue, story details or extracts of your translation, and don't describe them to others, without Equipouet's written permission.
> 3. **Keep your access personal.** Don't share your sign-in links or let anyone else use your account.
> 4. **Respect the other translators.** Don't share their nicknames or files.
> 5. **Don't reuse the work.** Only use the texts to translate this mod, not in another project.
> 6. **Report leaks.** If you share something by mistake or see a leak, tell Equipouet quickly.
>
> **How long:** rules 1 and 2 end for everything included in the public release, once it is out. Anything not released stays private. The other rules continue, even if you stop translating.
>
> **If you break these rules,** your access can be removed.
>
> **Leaving:** you can stop at any time. Please delete your copy of the files when you do.
>
> ☐ I have read these rules and I agree to follow them.

## Choix technique retenu

**Option A : l'accord est enregistré sur la fiche de chaque personne.** C'est le plus simple, et savoir qui a accepté le texte actuel suffit.

- **Données** : deux colonnes facultatives, version et date de l'accord, dans `testers` et `translators`. Seul le dernier accord est gardé.
- **Textes** : dans le code, avec un numéro de version par texte. Changer ce numéro redemande l'accord.
- **Contrôle** : dans `requireTester()` et `requireTranslator()`, déjà appelés par chaque page et chaque action. Seules la page d'accord, son envoi et la déconnexion acceptent une personne sans accord.
- **Vie privée** : page Privacy complétée (date et version de l'accord). Le mot « results », devenu inutile, est retiré.
- **Mise en ligne** : relancer `supabase/schema.sql` **avant** de déployer le code.

## Critères d'acceptation

1. Un testeur et un traducteur sans accord arrivent sur la page d'accord, avec le message qui explique le blocage.
2. Sans cocher la case, un message d'erreur s'affiche et l'espace reste bloqué.
3. Après l'accord, l'espace s'ouvre et la page d'accord ne revient plus.
4. Sans accord, aucune page, aucun téléchargement et aucune action de l'espace ne fonctionne, sauf la déconnexion.
5. Une nouvelle version du texte redemande l'accord.
6. Un accord donné sur une ancienne version du texte est refusé.
7. Une personne avec les deux accès doit accepter les deux textes.
8. L'admin affiche la date de l'accord, ou son absence, pour chaque personne.
9. La page Privacy mentionne l'accord enregistré.
10. Les tests existants de la bêta et des traducteurs passent toujours.

## Hors périmètre

- Modifier les textes depuis l'admin
- Historique des anciens accords
- Signature électronique, nom réel ou copie de l'accord par mail
- Interdiction de republier le mod après sa sortie publique
