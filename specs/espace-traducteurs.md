# Espace traducteurs

Statut : validée

## Objectif

Donner à chaque traducteur de Gortash Romance un espace privé pour récupérer les textes anglais, renvoyer sa traduction et indiquer son avancée. Equi gère tout depuis son admin.

L'interface est en anglais, comme le reste du site. Cette spec s'appuie sur l'espace bêta (`specs/espace-beta.md`).

## Comportement attendu

### Invitation et connexion

> **Remplacé** : l'invitation par mail et la connexion par lien ont laissé place aux comptes avec mot de passe. Voir `specs/comptes-invitation.md`.

1. Dans l'admin, Equi saisit un mail, un pseudo et une langue. Le traducteur reçoit un mail d'invitation dont le bouton le connecte directement à son espace : lien à usage unique, valable 1 h. Passé ce délai, il demande un nouveau lien sur `/login`.
2. La connexion est la même que pour la bêta : lien à usage unique reçu par mail, valable 1 h, confirmé par un bouton « Sign in ».
3. Après connexion : un traducteur arrive sur `/translate`, un testeur sur `/beta`. Une personne qui a les deux accès arrive sur `/beta` (ou sur `/translate` depuis son invitation de traducteur), et un lien permet de passer d'un espace à l'autre.

### Espace traducteur (`/translate`)

Le traducteur ne voit que sa langue.

- **Textes anglais** : numéro de version, date, note d'Equi (Markdown) et bouton de téléchargement.
- **Ma traduction** :
  - envoyer un fichier XML, en indiquant la version anglaise utilisée (la dernière par défaut) ;
  - liste des fichiers déjà envoyés, téléchargeables : date, version anglaise, pseudo.
- **État** : pas commencé, en cours ou terminé. Il le change quand il veut.
- **Avertissement** si son dernier fichier est basé sur une version anglaise plus ancienne que la dernière.

### Admin (`/equipouet/translations`)

- **Textes anglais** : publier une version (numéro, note, fichier XML) et corriger sa note. La dernière publiée est la version en cours.
- **Langues** : pour chacune, traducteur, état, dernier envoi, version anglaise utilisée et alerte si elle est dépassée. Tous les fichiers sont téléchargeables.
- **Traducteurs** : inviter, renvoyer l'invitation, retirer ou rendre l'accès, supprimer.
- **Mail à chaque fichier envoyé**, à `ADMIN_EMAIL`, avec un lien vers la langue.

### Nouvelle version anglaise

Les langues « terminées » repassent à « en cours ». Les fichiers envoyés sont conservés. Les traducteurs voient l'avertissement à leur prochaine visite.

## Cas d'erreur et cas limites

| Cas | Comportement |
|---|---|
| Langue déjà prise par un traducteur actif | Invitation refusée, message dans l'admin |
| Traducteur retiré | Accès bloqué dès la page ou l'action suivante ; ses fichiers et l'état de la langue restent ; la langue redevient libre |
| Nouveau traducteur sur une langue existante | Il retrouve tous les fichiers déjà envoyés et l'état en cours |
| Accès rendu alors que la langue a été redonnée | Refusé, message dans l'admin |
| Traducteur supprimé | Mail et pseudo effacés ; ses fichiers restent sous « Former translator » |
| Personne testeuse et traductrice, supprimée d'un seul espace | L'autre accès continue de marcher |
| Traducteur supprimé qui est aussi l'admin | Le compte admin est conservé |
| Mail déjà invité comme traducteur, ou pseudo déjà pris | Message dans l'admin, pas de doublon |
| Mail inconnu ou accès retiré sur `/login` | Même message neutre, aucun mail envoyé |
| Plusieurs demandes de lien | Un mail au maximum par minute et par adresse, tous espaces confondus |
| Invitation impossible à envoyer | Le traducteur est créé, l'admin affiche l'erreur et propose de renvoyer |
| Testeur qui ouvre `/translate`, ou traducteur qui ouvre `/beta` | Refusé, sauf s'il a les deux accès |
| Aucune version anglaise | « Nothing to translate yet », pas d'envoi possible |
| Fichier qui n'est pas un XML lisible | Refusé avec un message clair, rien n'est remplacé |
| Fichier de plus de 10 Mo ou vide | Refusé avec un message clair |
| Envoi interrompu | Rien n'est enregistré, message et possibilité de réessayer |
| Double clic sur « Envoyer » | Un seul envoi enregistré |
| Mail d'alerte impossible | Le fichier est enregistré, l'erreur est notée dans les logs |
| Numéro de version anglaise déjà utilisé | Message dans l'admin |
| Anciens liens `/beta/login` | Redirigés vers `/login`, y compris les liens de connexion déjà envoyés |

## Choix technique retenu

**Option A : table `translators` à part, connexion commune.** La bêta, déjà en ligne, n'a pas besoin de migration. Aucune nouvelle dépendance.

- **Accès** : `requireTranslator()` vérifie la table `translators` à chaque page et à chaque action, comme `requireTester()`.
- **Connexion** : `/beta/login` devient `/login`. Le mail est cherché dans `testers` et `translators`.
- **Tables** :
  - `languages` : nom et état ;
  - `translators` : compte, mail, pseudo, langue, accès. La base garantit un seul traducteur actif par langue ;
  - `source_versions` : versions du fichier anglais ;
  - `translation_files` : fichiers envoyés, liés à une langue et à une version anglaise.
- **Sécurité** : RLS activée sans aucune policy, tout passe par le serveur.
- **Fichiers** : bucket privé `translations`, envoi direct depuis le navigateur avec une autorisation créée par le serveur, téléchargement par lien temporaire. Un fichier envoyé n'est jamais écrasé.
- **Contrôle du XML** : lecture dans le navigateur avant l'envoi. Le serveur vérifie que le fichier est bien arrivé, sa taille et son type. Le contenu de la traduction n'est pas jugé.
- **Changement dans la bêta** : supprimer un testeur n'efface son compte de connexion que s'il n'est pas aussi traducteur ou admin.
- **Référencement** : `/login` et `/translate` exclus des moteurs de recherche et du sitemap.
- **Vie privée** : page Privacy complétée (mail, pseudo, langue, fichiers envoyés).

### Limites connues

- L'état est déclaré par le traducteur : le site ne vérifie pas qu'il manque des lignes.
- Le site ne montre pas quelles lignes anglaises ont changé. La note d'Equi doit l'expliquer.
- Les mails comptent dans le même quota Resend que les autres.

## Critères d'acceptation

1. Un traducteur invité reçoit le mail, se connecte sans mot de passe et arrive sur `/translate`.
2. Une deuxième invitation sur une langue déjà prise est refusée, même si deux demandes arrivent en même temps.
3. Un traducteur ne voit ni les autres langues, ni leurs fichiers, ni `/beta`. Un testeur ne voit pas `/translate`.
4. Une personne avec les deux accès passe d'un espace à l'autre sans se reconnecter.
5. Les anciens liens `/beta/login` et `/beta/login/confirm` mènent à la nouvelle page et fonctionnent.
6. Sans connexion, `/translate` redirige et n'expose aucun fichier.
7. Après retrait de l'accès, la page ou l'action suivante est refusée.
8. Un traducteur ne peut ouvrir aucune page de l'admin ni lancer aucune de ses actions.
9. Avec la clé publique Supabase, aucune table ni aucun fichier de traduction n'est lisible.
10. Le traducteur télécharge le fichier anglais en cours ; sans version, il voit « Nothing to translate yet ».
11. Un fichier XML valide est enregistré avec sa version anglaise, et les envois précédents restent téléchargeables.
12. Un fichier illisible, vide ou trop lourd est refusé et rien n'est enregistré.
13. Chaque envoi envoie un mail à Equi ; si l'envoi du mail échoue, le fichier est quand même enregistré.
14. L'état choisi par le traducteur est visible dans l'admin.
15. Publier une version anglaise repasse les langues « terminées » à « en cours » et affiche l'avertissement.
16. Un remplaçant retrouve les fichiers et l'état de la langue.
17. Supprimer un traducteur efface ses données personnelles et conserve ses fichiers.
18. Supprimer une personne d'un espace ne coupe pas son accès à l'autre.
19. Les tests existants de la bêta passent toujours.

## Hors périmètre

- Éditeur de traduction dans le site
- Plusieurs traducteurs par langue, ou plusieurs langues par traducteur
- Comparaison entre deux versions anglaises
- Calcul automatique de l'avancée
- Mail aux traducteurs à chaque nouvelle version anglaise
- Affichage public des langues disponibles
- Intégration automatique des traductions dans le mod
