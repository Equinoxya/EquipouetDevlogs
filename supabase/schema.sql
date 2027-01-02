-- Equipouet Devlog : schéma à coller dans Supabase > SQL Editor

create table if not exists public.posts (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  title text not null,
  excerpt text not null default '',
  content text not null default '',
  cover_url text,
  published boolean not null default false,
  published_at timestamptz,
  emailed_at timestamptz,
  bluesky_posted_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists posts_published_idx on public.posts (published, published_at desc);

create table if not exists public.abonnes (
  id uuid primary key default gen_random_uuid(),
  email text not null unique,
  confirme boolean not null default false,
  token uuid not null default gen_random_uuid() unique,
  confirmation_sent_at timestamptz,
  created_at timestamptz not null default now()
);

-- RLS partout
alter table public.posts enable row level security;
alter table public.abonnes enable row level security;

-- L'admin est identifié par app_metadata.role = 'admin' (non modifiable par l'utilisateur)
create or replace function public.is_admin() returns boolean
language sql stable security invoker
set search_path = ''
as $$ select coalesce((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin', false) $$;

-- posts : lecture publique des posts publiés, tout pour l'admin
drop policy if exists "posts publics" on public.posts;
create policy "posts publics" on public.posts for select
  to anon, authenticated using (published = true);

drop policy if exists "admin lit tout" on public.posts;
create policy "admin lit tout" on public.posts for select
  to authenticated using ((select public.is_admin()));

drop policy if exists "admin insere" on public.posts;
create policy "admin insere" on public.posts for insert
  to authenticated with check ((select public.is_admin()));

drop policy if exists "admin modifie" on public.posts;
create policy "admin modifie" on public.posts for update
  to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));

drop policy if exists "admin supprime" on public.posts;
create policy "admin supprime" on public.posts for delete
  to authenticated using ((select public.is_admin()));

-- abonnes : aucune policy pour anon. Les inscriptions passent par le serveur (clé secrète).
drop policy if exists "admin lit abonnes" on public.abonnes;
create policy "admin lit abonnes" on public.abonnes for select
  to authenticated using ((select public.is_admin()));

-- Exposition à la Data API (les nouvelles tables ne sont plus exposées automatiquement)
grant select on public.posts to anon;
grant select, insert, update, delete on public.posts to authenticated;
grant select on public.abonnes to authenticated;
grant all on public.posts, public.abonnes to service_role;
revoke truncate, trigger, references on public.posts, public.abonnes from anon, authenticated;

-- RGPD : les inscriptions jamais confirmées sont supprimées après 7 jours
create extension if not exists pg_cron;
select cron.schedule(
  'purge-unconfirmed-subscribers',
  '17 3 * * *',
  $$ delete from public.abonnes where confirme = false and created_at < now() - interval '7 days' $$
);

-- Après avoir créé ton compte (Authentication > Users > Add user), donne-toi le rôle admin :
-- update auth.users
--   set raw_app_meta_data = raw_app_meta_data || '{"role":"admin"}'
--   where email = 'ton@email.fr';

-- Commentaires (modérés : visibles seulement une fois approuvés)
create table if not exists public.comments (
  id uuid primary key default gen_random_uuid(),
  post_id uuid not null references public.posts(id) on delete cascade,
  author_name text not null check (char_length(author_name) between 1 and 40),
  body text not null check (char_length(body) between 1 and 2000),
  approved boolean not null default false,
  notified boolean not null default false, -- inclus dans un mail de notification
  created_at timestamptz not null default now()
);
create index if not exists comments_post_idx on public.comments (post_id, approved, created_at);
alter table public.comments add column if not exists notified boolean not null default false;
alter table public.comments enable row level security;

drop policy if exists "commentaires publics" on public.comments;
create policy "commentaires publics" on public.comments for select
  to anon, authenticated
  using (approved = true and exists (select 1 from public.posts p where p.id = post_id and p.published = true));
drop policy if exists "admin lit commentaires" on public.comments;
create policy "admin lit commentaires" on public.comments for select
  to authenticated using ((select public.is_admin()));
drop policy if exists "admin modifie commentaires" on public.comments;
create policy "admin modifie commentaires" on public.comments for update
  to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));
drop policy if exists "admin supprime commentaires" on public.comments;
create policy "admin supprime commentaires" on public.comments for delete
  to authenticated using ((select public.is_admin()));

-- Les nouveaux commentaires passent par le serveur (clé secrète), jamais directement par le navigateur.
revoke all on public.comments from anon, authenticated;
grant select on public.comments to anon;
grant select, update, delete on public.comments to authenticated;
grant all on public.comments to service_role;

-- Réponse de l'admin à un commentaire (affichée sous le commentaire)
alter table public.comments add column if not exists reply text check (char_length(reply) <= 2000);
alter table public.comments add column if not exists replied_at timestamptz;

-- Posts programmés : publiés automatiquement par /api/cron/publish-scheduled
alter table public.posts add column if not exists scheduled_at timestamptz;
alter table public.posts add column if not exists schedule_email boolean not null default false;
alter table public.posts add column if not exists schedule_bluesky boolean not null default false;
alter table public.posts add column if not exists schedule_accroche text;
create index if not exists posts_scheduled_idx on public.posts (scheduled_at) where published = false;

-- Images envoyées depuis l'admin (bucket public : lecture libre, écriture admin seulement)
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('images', 'images', true, 5242880, array['image/jpeg', 'image/png', 'image/webp', 'image/gif'])
on conflict (id) do update set public = excluded.public,
  file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "admin envoie images" on storage.objects;
create policy "admin envoie images" on storage.objects for insert
  to authenticated with check (bucket_id = 'images' and (select public.is_admin()));
drop policy if exists "admin modifie images" on storage.objects;
create policy "admin modifie images" on storage.objects for update
  to authenticated using (bucket_id = 'images' and (select public.is_admin()));
drop policy if exists "admin supprime images" on storage.objects;
create policy "admin supprime images" on storage.objects for delete
  to authenticated using (bucket_id = 'images' and (select public.is_admin()));

-- Type d'article : devlog (journal) ou guide ("Comment faire…")
alter table public.posts add column if not exists kind text not null default 'devlog'
  check (kind in ('devlog', 'guide'));
create index if not exists posts_kind_idx on public.posts (kind, published, published_at desc);

-- Niveau des guides (optionnel)
alter table public.posts add column if not exists level text
  check (level in ('beginner', 'intermediate', 'advanced'));

-- Humeur des devlogs (optionnel), affichée sur la frise
alter table public.posts add column if not exists mood text
  check (mood in ('building', 'shipped', 'stuck', 'inspired', 'reflecting'));

-- Likes : un identifiant aléatoire par navigateur ET par post (aucun lien possible entre deux likes)
create table if not exists public.likes (
  id uuid primary key,
  post_id uuid not null references public.posts(id) on delete cascade,
  created_at timestamptz not null default now()
);
create index if not exists likes_post_idx on public.likes (post_id);
create index if not exists likes_created_idx on public.likes (created_at);
alter table public.likes enable row level security;

-- Aucune policy : lecture et écriture passent par le serveur (clé secrète).
revoke all on public.likes from anon, authenticated;
grant all on public.likes to service_role;

-- ---------------------------------------------------------------------------
-- Espace bêta testeurs (voir specs/espace-beta.md)
-- RLS activée sans aucune policy : tout passe par le serveur (clé secrète).
-- ---------------------------------------------------------------------------

create table if not exists public.testers (
  user_id uuid primary key references auth.users(id) on delete cascade,
  email text not null unique,
  pseudo text not null check (char_length(pseudo) between 1 and 40),
  active boolean not null default true,
  created_at timestamptz not null default now()
);
create unique index if not exists testers_pseudo_idx on public.testers (lower(pseudo));

-- La dernière version publiée est la version en cours.
create table if not exists public.beta_versions (
  id uuid primary key default gen_random_uuid(),
  number text not null unique check (char_length(number) between 1 and 40),
  notes text not null default '' check (char_length(notes) <= 10000),
  drive_url text not null check (drive_url like 'https://drive.google.com/%'),
  created_at timestamptz not null default now()
);

-- tester_id vide = testeur supprimé ("Former tester").
create table if not exists public.beta_bugs (
  id uuid primary key,
  tester_id uuid references public.testers(user_id) on delete set null,
  version_id uuid not null references public.beta_versions(id),
  title text not null check (char_length(title) between 1 and 100),
  description text not null check (char_length(description) between 1 and 4000),
  severity text not null check (severity in ('blocking', 'major', 'minor')),
  status text not null default 'new' check (status in ('new', 'in_progress', 'fixed', 'rejected')),
  screenshot_path text unique,
  reply text check (char_length(reply) <= 2000),
  created_at timestamptz not null default now()
);
create index if not exists beta_bugs_created_idx on public.beta_bugs (created_at desc);
create index if not exists beta_bugs_tester_idx on public.beta_bugs (tester_id);
create index if not exists beta_bugs_version_idx on public.beta_bugs (version_id);

alter table public.testers enable row level security;
alter table public.beta_versions enable row level security;
alter table public.beta_bugs enable row level security;

revoke all on public.testers, public.beta_versions, public.beta_bugs from anon, authenticated;
grant all on public.testers, public.beta_versions, public.beta_bugs to service_role;

-- Captures des bugs : bucket privé, aucune policy (liens temporaires créés par le serveur)
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('beta', 'beta', false, 5242880, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do update set public = excluded.public,
  file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;

-- ---------------------------------------------------------------------------
-- Espace traducteurs (voir specs/espace-traducteurs.md)
-- RLS activée sans aucune policy : tout passe par le serveur (clé secrète).
-- ---------------------------------------------------------------------------

create table if not exists public.languages (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 1 and 40),
  status text not null default 'not_started' check (status in ('not_started', 'in_progress', 'done')),
  created_at timestamptz not null default now()
);
create unique index if not exists languages_name_idx on public.languages (lower(name));

create table if not exists public.translators (
  user_id uuid primary key references auth.users(id) on delete cascade,
  email text not null unique,
  pseudo text not null check (char_length(pseudo) between 1 and 40),
  language_id uuid not null references public.languages(id),
  active boolean not null default true,
  created_at timestamptz not null default now()
);
create unique index if not exists translators_pseudo_idx on public.translators (lower(pseudo));
-- Un seul traducteur actif par langue
create unique index if not exists translators_active_language_idx on public.translators (language_id) where active;
create index if not exists translators_language_idx on public.translators (language_id);

-- Versions du fichier anglais. La dernière publiée est la version en cours.
create table if not exists public.source_versions (
  id uuid primary key default gen_random_uuid(),
  number text not null unique check (char_length(number) between 1 and 40),
  notes text not null default '' check (char_length(notes) <= 10000),
  file_path text not null unique,
  created_at timestamptz not null default now()
);

-- Fichiers envoyés, jamais écrasés. translator_id vide = traducteur supprimé ("Former translator").
create table if not exists public.translation_files (
  id uuid primary key,
  language_id uuid not null references public.languages(id),
  source_version_id uuid not null references public.source_versions(id),
  translator_id uuid references public.translators(user_id) on delete set null,
  file_path text not null unique,
  created_at timestamptz not null default now()
);
create index if not exists translation_files_language_idx on public.translation_files (language_id, created_at desc);
create index if not exists translation_files_source_idx on public.translation_files (source_version_id);
create index if not exists translation_files_translator_idx on public.translation_files (translator_id);

-- Une nouvelle version anglaise rouvre les langues terminées.
create or replace function public.reopen_languages() returns trigger
language plpgsql security invoker
set search_path = ''
as $$
begin
  update public.languages set status = 'in_progress' where status = 'done';
  return new;
end
$$;
create or replace trigger source_versions_reopen_languages
  after insert on public.source_versions
  for each row execute function public.reopen_languages();

alter table public.languages enable row level security;
alter table public.translators enable row level security;
alter table public.source_versions enable row level security;
alter table public.translation_files enable row level security;

revoke all on public.languages, public.translators, public.source_versions, public.translation_files
  from anon, authenticated;
grant all on public.languages, public.translators, public.source_versions, public.translation_files
  to service_role;

-- Fichiers XML : bucket privé, aucune policy (liens temporaires créés par le serveur)
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('translations', 'translations', false, 10485760, array['text/xml'])
on conflict (id) do update set public = excluded.public,
  file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;

-- ---------------------------------------------------------------------------
-- Accord de confidentialité : dernière version acceptée et date (vide = pas encore accepté)
-- ---------------------------------------------------------------------------
alter table public.testers add column if not exists agreement_version integer;
alter table public.testers add column if not exists agreed_at timestamptz;
alter table public.translators add column if not exists agreement_version integer;
alter table public.translators add column if not exists agreed_at timestamptz;

-- ---------------------------------------------------------------------------
-- Comptes sur invitation
-- ---------------------------------------------------------------------------
-- Réseau où Equi connaît la personne (Discord, Bluesky...)
alter table public.testers add column if not exists network text check (char_length(network) between 1 and 40);
alter table public.translators add column if not exists network text check (char_length(network) between 1 and 40);

-- Le lien n'est jamais enregistré, seulement son empreinte.
create table if not exists public.invitations (
  id uuid primary key default gen_random_uuid(),
  token_hash text not null unique,
  space text not null check (space in ('beta', 'translate')),
  note text not null default '' check (char_length(note) <= 100),
  expires_at timestamptz not null default now() + interval '7 days',
  used_at timestamptz,
  created_at timestamptz not null default now()
);

-- Essais de connexion et dernier mail envoyé, par empreinte d'adresse.
create table if not exists public.login_attempts (
  email_hash text primary key,
  failures integer not null default 0,
  blocked_until timestamptz,
  mail_sent_at timestamptz,
  updated_at timestamptz not null default now()
);

alter table public.invitations enable row level security;
alter table public.login_attempts enable row level security;
revoke all on public.invitations, public.login_attempts from anon, authenticated;
grant all on public.invitations, public.login_attempts to service_role;

-- Utilise l'invitation et ouvre l'accès en une seule fois : en cas d'erreur, rien n'est gardé.
-- Renvoie l'espace ouvert, ou null si l'invitation n'est plus valable.
create or replace function public.use_invitation(
  p_token_hash text, p_user_id uuid, p_email text, p_pseudo text, p_network text, p_language text
) returns text language plpgsql set search_path = '' as $$
declare
  v_space text;
  v_language uuid;
begin
  update public.invitations set used_at = now()
    where token_hash = p_token_hash and used_at is null and expires_at > now()
    returning space into v_space;
  if v_space = 'beta' then
    insert into public.testers (user_id, email, pseudo, network) values (p_user_id, p_email, p_pseudo, p_network);
  elsif v_space = 'translate' then
    insert into public.languages (name) values (p_language) on conflict (lower(name)) do nothing;
    select id into v_language from public.languages where lower(name) = lower(p_language);
    insert into public.translators (user_id, email, pseudo, network, language_id)
      values (p_user_id, p_email, p_pseudo, p_network, v_language);
  end if;
  return v_space;
end $$;

-- Compte un essai de connexion avant de vérifier le mot de passe. Faux si l'adresse est bloquée.
-- Le 10e essai de suite bloque les suivants pendant 15 minutes. Une connexion réussie remet à zéro.
create or replace function public.take_login_attempt(p_email_hash text)
returns boolean language plpgsql set search_path = '' as $$
declare
  v_row public.login_attempts;
begin
  delete from public.login_attempts where updated_at < now() - interval '30 days';
  insert into public.login_attempts (email_hash) values (p_email_hash) on conflict do nothing;
  select * into v_row from public.login_attempts where email_hash = p_email_hash for update;
  if v_row.blocked_until > now() then return false; end if;
  if v_row.blocked_until is not null then v_row.failures := 0; end if;
  update public.login_attempts set
    failures = v_row.failures + 1,
    blocked_until = case when v_row.failures + 1 >= 10 then now() + interval '15 minutes' end,
    updated_at = now()
    where email_hash = p_email_hash;
  return true;
end $$;

-- Au plus un mail par minute et par adresse. Faux s'il faut attendre.
create or replace function public.take_mail_slot(p_email_hash text)
returns boolean language plpgsql set search_path = '' as $$
begin
  insert into public.login_attempts as a (email_hash, mail_sent_at) values (p_email_hash, now())
    on conflict (email_hash) do update set mail_sent_at = now(), updated_at = now()
    where a.mail_sent_at is null or a.mail_sent_at < now() - interval '1 minute';
  return found;
end $$;

-- Comptes dont le mail n'est pas confirmé (la table auth.users n'est pas lisible par l'API).
create or replace function public.unconfirmed_accounts()
returns setof uuid language sql stable security definer set search_path = '' as $$
  select id from auth.users where email_confirmed_at is null
$$;

revoke execute on function public.use_invitation, public.take_login_attempt, public.take_mail_slot, public.unconfirmed_accounts
  from public, anon, authenticated;
grant execute on function public.use_invitation, public.take_login_attempt, public.take_mail_slot, public.unconfirmed_accounts
  to service_role;
