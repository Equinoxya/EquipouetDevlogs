# Comptes sur invitation

Statut : validée

## Objectif

Permettre aux bêta testeurs et aux traducteurs de créer leur compte avec un mot de passe, à partir d'un lien d'invitation qu'Equi leur envoie elle-même, puis de se connecter quand ils veulent.

L'interface est en anglais, comme le reste du site. Cette spec remplace la partie « Invitation et connexion » de `specs/espace-beta.md` et `specs/espace-traducteurs.md`. L'accord de confidentialité ne change pas (`specs/accord-confidentialite.md`).

## Comportement attendu

### Inviter (admin)

1. Equi crée une invitation depuis l'onglet des testeurs ou celui des traducteurs, avec une note facultative (« Karlach, Discord »).
2. Le lien s'affiche **une seule fois**, avec un bouton pour le copier. Il marche une fois, pendant 7 jours.
3. Les invitations en attente sont listées avec leur note et leur date d'expiration. Equi peut les annuler.

L'invitation par mail disparaît.

### Créer son compte (`/join/…`)

| Champ | Règle |
|---|---|
| Network | Discord, Bluesky, Instagram, TikTok ou Other (à préciser) |
| Nickname | 40 caractères max. Aide : « The nickname Equipouet knows you by on this network, so she can contact you if there's a problem. » |
| Email | Sert à se connecter et à récupérer son mot de passe |
| Language | Traducteurs seulement. Liste des langues du jeu, ou Other (à préciser). Une langue déjà prise n'est pas sélectionnable |
| Password | 12 caractères minimum, avec une majuscule, une minuscule, un chiffre et un caractère spécial. Une liste se coche pendant la saisie |
| Confirm password | Identique au premier |

La page précise que les autres membres voient le pseudo, mais ni le réseau ni le mail.

Après l'envoi, la personne reçoit un mail pour confirmer son adresse (lien valable 1 h, confirmé par un bouton). Elle est alors connectée, accepte l'accord de confidentialité et entre dans son espace.

### Ajouter un deuxième accès

Une personne qui a déjà un compte se connecte, puis ouvre son nouveau lien d'invitation. Un message en haut de la page indique le compte utilisé, avec un bouton pour en changer. Elle indique seulement son réseau, son pseudo et sa langue si besoin. Son mail et son mot de passe ne changent pas.

### Se connecter (`/login`)

- Une seule page pour tout le monde, Equi comprise : mail et mot de passe.
- Equi arrive sur `/equipouet`, un testeur sur `/beta`, un traducteur sur `/translate`. Avec les deux accès, on arrive sur `/beta`.
- Le lien « Admin » disparaît. `/equipouet/login` redirige vers `/login`.

### Mot de passe oublié

La personne saisit son mail et reçoit un lien valable 1 h. Elle choisit un nouveau mot de passe, et ses autres appareils sont déconnectés.

### Admin

Chaque fiche affiche le réseau, le pseudo, le mail, l'état de l'accord, et « Email not confirmed » si besoin. Equi ne voit jamais les mots de passe. Retirer, rendre l'accès et supprimer ne changent pas.

## Cas d'erreur et cas limites

| Cas | Comportement |
|---|---|
| Invitation expirée, annulée, déjà utilisée ou inconnue | Même message : « This invitation is no longer valid. Ask Equipouet for a new one. » |
| Aperçu du lien par Discord ou un autre réseau | Le lien reste valable : seul l'envoi du formulaire l'utilise |
| Deux inscriptions en même temps avec le même lien | Une seule réussit |
| Mots de passe différents, ou règles non respectées | Message clair, le reste du formulaire est conservé |
| Mot de passe de plus de 72 octets | Refusé avec un message (limite du hash) |
| Mot de passe identique au mail ou au pseudo | Refusé avec un message |
| Pseudo déjà pris | Refusé avec un message, l'invitation reste valable |
| Langue prise entre-temps | Refusé avec un message, l'invitation reste valable |
| Mail déjà utilisé | Message qui invite à se connecter, puis à rouvrir le lien. L'invitation reste valable |
| Accès déjà ouvert dans cet espace | Message, l'invitation reste valable |
| Erreur pendant l'inscription | Rien n'est gardé, l'invitation reste valable |
| Mail de confirmation impossible à envoyer, perdu ou expiré | Le compte existe. Se connecter avec le bon mot de passe permet de redemander le mail |
| Faute de frappe dans le mail | Equi voit « Email not confirmed », supprime la fiche et crée un nouveau lien |
| Mauvais mail ou mauvais mot de passe | Même message : « Wrong email or password. » |
| Accès retiré | « Wrong email or password. » à la connexion, et blocage dès la page ou l'action suivante |
| 10 mots de passe faux de suite pour un mail | Connexion bloquée 15 minutes pour ce mail. Choisir un nouveau mot de passe la débloque |
| Mot de passe oublié avec un mail inconnu | Même message neutre, aucun mail envoyé |
| Plusieurs demandes de mail | Un mail au maximum par minute et par adresse |
| Lien de mot de passe expiré ou déjà utilisé | Message et possibilité d'en demander un autre |
| Testeur ou traducteur qui ouvre l'admin | Refusé, comme aujourd'hui |

## Choix technique retenu

**Option A : Supabase Auth et une table d'invitations.** Aucun nouveau service, et les protections actuelles des espaces restent.

- **Mots de passe** : hashés par Supabase (bcrypt), jamais enregistrés dans nos tables ni dans les logs.
- **Table `invitations`** : empreinte du lien (SHA-256), espace, note, expiration, date d'utilisation. Le lien lui-même n'est jamais enregistré.
- **Tables `testers` et `translators`** : une colonne de plus pour le réseau. La base garantit déjà un pseudo unique et un traducteur actif par langue.
- **Table `login_attempts`** : échecs de connexion et dernier mail envoyé, par empreinte d'adresse. Nécessaire car toutes les connexions passent par le serveur, donc la limite par IP de Supabase ne suffit pas.
- **Inscription** : côté serveur, avec la clé secrète. Les inscriptions publiques restent désactivées dans Supabase.
- **Sécurité** : RLS activée sans aucune policy sur les nouvelles tables. `/join` et les pages de mot de passe sont exclus des moteurs de recherche.
- **Vie privée** : page Privacy complétée (réseau, mot de passe hashé, invitations, tentatives de connexion).
- **Mise en ligne** : relancer `supabase/schema.sql` **avant** de déployer le code.

### Limites connues

- Quelqu'un qui connaît un mail peut bloquer sa connexion 15 minutes en se trompant exprès. Le mot de passe oublié permet de débloquer.
- Avec une invitation valable, on peut savoir si un mail a déjà un compte.
- Toute personne qui reçoit le lien peut s'en servir : Equi doit l'envoyer en privé.

## Critères d'acceptation

1. Equi crée une invitation, copie le lien, et la voit en attente avec sa note.
2. Un testeur crée son compte, confirme son mail, accepte l'accord et arrive sur `/beta`.
3. Un traducteur fait de même avec sa langue et arrive sur `/translate`.
4. Une invitation expirée, annulée, utilisée ou inconnue ne permet rien, et ouvrir le lien ne l'utilise pas.
5. Deux envois simultanés du même lien créent un seul compte.
6. Chaque erreur du formulaire affiche son message, conserve la saisie (sauf les mots de passe) et laisse l'invitation valable.
7. Sans mail confirmé, la connexion est refusée et le mail peut être redemandé.
8. Chacun se connecte sur `/login` et arrive au bon endroit, Equi comprise.
9. Un mauvais mail, un mauvais mot de passe et un accès retiré donnent le même message.
10. Après 10 échecs, même le bon mot de passe est refusé pendant 15 minutes.
11. Le mot de passe oublié permet d'en choisir un nouveau, l'ancien ne marche plus et les autres appareils sont déconnectés.
12. Un mail inconnu reçoit la même réponse, sans mail envoyé.
13. Une personne connectée ajoute un deuxième accès avec une nouvelle invitation.
14. L'admin affiche le réseau et l'état du mail ; les autres membres ne voient ni l'un ni l'autre.
15. Aucune des nouvelles tables n'est lisible avec la clé publique, et le lien d'invitation n'apparaît pas en clair dans la base.
16. Un testeur ou un traducteur ne peut ni créer ni annuler une invitation.
17. La page Privacy est à jour.
18. Les tests existants des espaces et de l'accord passent toujours, adaptés à la nouvelle connexion.

## Hors périmètre

- Inscription sans invitation
- Modifier soi-même son pseudo, son réseau, son mail ou sa langue
- Connexion avec Discord, Google ou un autre réseau
- Double authentification
