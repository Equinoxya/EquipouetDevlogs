# Espace bêta testeurs

Statut : validée

## Objectif

Donner aux bêta testeurs de Gortash Romance un espace privé pour télécharger le mod, suivre les scènes à tester et signaler les bugs. Equi gère tout depuis son admin.

L'interface est en anglais, comme le reste du site.

## Comportement attendu

### Invitation et connexion

1. Dans l'admin, Equi saisit un mail et un pseudo. Le testeur est créé et reçoit un mail d'invitation dont le bouton le connecte directement : lien à usage unique, valable 1 h.
2. Ensuite, ou si le lien de l'invitation n'est plus valable : sur `/login`, le testeur saisit son mail et reçoit un lien de connexion à usage unique, valable 1 h.
3. Ce lien ouvre une page avec un bouton « Sign in ». La connexion se fait au clic sur le bouton, pas à l'ouverture de la page.
4. Il arrive sur `/beta` et peut se déconnecter à tout moment.

### Espace testeur (`/beta`)

- **Version** : numéro, date, nouveautés (Markdown) et bouton vers Google Drive.
- **Scènes** : titre, consigne, et son résultat sur la version en cours : à tester, OK ou bug. Il peut changer son résultat.
- **Cocher « bug »** ouvre le formulaire de bug avec la scène déjà choisie.
- **Signaler un bug** :
  - titre (100 caractères max) et description (4000 max), obligatoires ;
  - gravité : bloquant, majeur ou mineur ;
  - scène facultative (« Other » par défaut) ;
  - version remplie avec la version en cours, modifiable ;
  - une capture facultative.
- **Bugs** : ceux de tous les testeurs, avec pseudo, état et réponse d'Equi. Filtre par état.

### Admin (`/equipouet/beta`)

- **Testeurs** : inviter, renvoyer l'invitation, retirer ou rendre l'accès, supprimer.
- **Versions** : publier une version (numéro, nouveautés, lien Drive) et la corriger. La dernière publiée est la version en cours.
- **Scènes** : ajouter, modifier, ordonner, archiver. Pour chaque scène : nombre de OK et de bugs sur la version en cours.
- **Bugs** : changer l'état (nouveau, en cours, corrigé, refusé), répondre, supprimer.
- **Mail à chaque nouveau bug**, envoyé à `ADMIN_EMAIL`, avec un lien vers le bug.

### Nouvelle version

Toutes les scènes repassent à « à tester ». Les résultats des versions précédentes sont conservés.

## Cas d'erreur et cas limites

| Cas | Comportement |
|---|---|
| Mail inconnu ou accès retiré sur `/beta/login` | Même message que pour un testeur valide, aucun mail envoyé |
| Plusieurs demandes de lien | Un mail au maximum par minute et par adresse, même message |
| Lien expiré ou déjà utilisé | Message clair et bouton pour en demander un autre |
| Envoi du lien impossible | Même message neutre ; l'erreur est notée dans les logs |
| Envoi de l'invitation impossible | Le testeur est créé, l'admin affiche l'erreur et propose de renvoyer |
| Mail déjà invité | Message dans l'admin, pas de doublon |
| Pseudo déjà pris | Message dans l'admin |
| Visiteur non connecté sur `/beta` | Redirection vers `/beta/login` |
| Accès retiré pendant une session | Bloqué dès la page ou l'action suivante ; ses bugs restent |
| Testeur supprimé | Compte, mail et résultats effacés ; ses bugs restent sous « Former tester » |
| Testeur qui ouvre l'admin | Refusé, comme aujourd'hui |
| Aucune version publiée | « Nothing to test yet » ; ni scènes ni formulaire de bug |
| Lien Drive invalide | Refusé dans l'admin : il doit commencer par `https://drive.google.com/` |
| Capture trop lourde ou mauvais format | Message clair, texte conservé (JPEG, PNG ou WebP, 5 Mo max) |
| Envoi de la capture impossible | Le bug n'est pas envoyé, texte conservé, possibilité d'envoyer sans capture |
| Mail d'alerte impossible | Le bug est enregistré, l'erreur est notée dans les logs |
| Double clic sur « Envoyer » | Un seul bug créé |
| Scène archivée | Elle disparaît de la liste, ses bugs restent visibles |

## Choix technique retenu

**Option A : table `testers` et mails Resend.** Un accès retiré est bloqué tout de suite, et les mails gardent le design du site. Aucune nouvelle dépendance dans le site (Playwright est ajouté pour les tests seulement).

- **Comptes** : Supabase Auth, sans inscription publique. Le lien est créé côté serveur avec la clé secrète, puis envoyé par Resend.
- **Accès** : `requireTester()` vérifie la table `testers` à chaque page et à chaque action. L'admin garde `requireAdmin()`.
- **Tables** : `testers`, `beta_versions`, `beta_scenes`, `beta_results` (un résultat par testeur, scène et version), `beta_bugs`.
- **Sécurité** : RLS activée sans aucune policy. Tout passe par le serveur, comme pour les likes.
- **Captures** : bucket privé `beta`, affichées avec des liens temporaires. Envoi direct du navigateur vers Supabase avec une autorisation créée par le serveur, car Vercel limite la taille des requêtes à 4,5 Mo.
- **Mod** : 790 Mo, hébergé sur Google Drive. Le site stocke seulement le lien.
- **Référencement** : `/beta` exclu des moteurs de recherche et du sitemap.
- **Vie privée** : page Privacy complétée (mail, pseudo, bugs, captures, Google Drive).

### Limites connues

- Le lien Drive reste connu d'un ancien testeur : Equi doit aussi le retirer du dossier Drive. L'admin le rappelle au moment du retrait.
- Chaque testeur a besoin d'un compte Google ajouté au dossier Drive.
- Un testeur peut toujours partager le fichier du mod.
- Les mails de bugs et de connexion comptent dans le même quota Resend que les mails aux abonnés.

## Critères d'acceptation

1. Un testeur invité reçoit le mail, se connecte sans mot de passe et arrive sur `/beta`.
2. Ouvrir le lien de connexion sans cliquer sur « Sign in » ne le consomme pas.
3. Un mail inconnu et un mail invité obtiennent exactement le même message.
4. Un lien expiré ou déjà utilisé ne connecte pas.
5. Sans connexion, `/beta` redirige et n'expose ni le lien Drive ni les bugs.
6. Après retrait de l'accès, la page ou l'action suivante est refusée.
7. Un testeur ne peut ouvrir aucune page de l'admin ni lancer aucune de ses actions.
8. Avec la clé publique Supabase, aucune table ni capture de la bêta n'est lisible.
9. Le testeur voit la dernière version et son bouton Drive ; sans version, il voit « Nothing to test yet ».
10. Un résultat de scène est enregistré, modifiable, et compté dans l'admin.
11. Publier une version remet les scènes à « à tester » sans effacer les anciens résultats.
12. Un bug envoyé apparaît chez tous les testeurs avec le pseudo, jamais le mail.
13. Chaque nouveau bug envoie un mail à Equi ; si l'envoi échoue, le bug est quand même enregistré.
14. Une capture refusée affiche un message et conserve le texte saisi.
15. Un changement d'état ou une réponse d'Equi est visible par les testeurs.
16. Supprimer un testeur efface ses données personnelles et conserve ses bugs.

## Hors périmètre

- Espace traducteurs (autre spec)
- Candidature publique
- Discussion entre testeurs sous un bug
- Mail aux testeurs à chaque nouvelle version ou réponse
- Ajout automatique des testeurs au dossier Google Drive
- Suivi des téléchargements
