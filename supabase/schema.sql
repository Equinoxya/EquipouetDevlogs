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
