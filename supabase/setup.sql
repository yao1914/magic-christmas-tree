-- Magic Christmas Tree: Supabase setup
-- Paste this whole file into Supabase -> SQL Editor -> New query, then click Run.
-- Safe to run more than once.

-- 1. Trees table: one row per tree you build
create table if not exists public.trees (
  id          uuid primary key default gen_random_uuid(),
  owner_id    uuid not null default auth.uid() references auth.users(id) on delete cascade,
  title       text not null default 'My Christmas Tree',
  letter      text not null default '',
  photos      jsonb not null default '[]',   -- [{ path, position, rotation }]
  settings    jsonb not null default '{}',   -- { photoScale, photoRotation }
  share_id    text unique,                   -- random id used in the share link
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

-- 2. Only the owner can see / change their own trees
alter table public.trees enable row level security;

-- Logged-in users may use the table through the API (RLS below still limits them to their own rows).
-- Anonymous viewers get NO direct table access; they only use get_shared_tree() below.
grant select, insert, update, delete on public.trees to authenticated;
revoke all on public.trees from anon;

drop policy if exists "owner select" on public.trees;
drop policy if exists "owner insert" on public.trees;
drop policy if exists "owner update" on public.trees;
drop policy if exists "owner delete" on public.trees;

create policy "owner select" on public.trees for select to authenticated using (auth.uid() = owner_id);
create policy "owner insert" on public.trees for insert to authenticated with check (auth.uid() = owner_id);
create policy "owner update" on public.trees for update to authenticated using (auth.uid() = owner_id) with check (auth.uid() = owner_id);
create policy "owner delete" on public.trees for delete to authenticated using (auth.uid() = owner_id);

-- 3. Viewers (no login) can fetch ONE tree only if they know its share_id.
--    They cannot list or browse other trees.
create or replace function public.get_shared_tree(p_share_id text)
returns table (title text, letter text, photos jsonb, settings jsonb)
language sql
stable
security definer
set search_path = public
as $$
  select t.title, t.letter, t.photos, t.settings
  from public.trees t
  where t.share_id = p_share_id
    and p_share_id is not null;
$$;

revoke all on function public.get_shared_tree(text) from public;
grant execute on function public.get_shared_tree(text) to anon, authenticated;

-- 4. Photo storage. Files are readable by exact URL (random names), but nobody can list them.
--    Users can only upload/delete inside their own folder: <user-id>/...
insert into storage.buckets (id, name, public)
values ('tree-photos', 'tree-photos', true)
on conflict (id) do nothing;

drop policy if exists "owner upload photos" on storage.objects;
drop policy if exists "owner delete photos" on storage.objects;
drop policy if exists "owner read photos" on storage.objects;

-- Owner can see their own files (Supabase needs this to delete them). Others still cannot list anything.
create policy "owner read photos" on storage.objects for select to authenticated
  using (bucket_id = 'tree-photos' and (storage.foldername(name))[1] = auth.uid()::text);

create policy "owner upload photos" on storage.objects for insert to authenticated
  with check (bucket_id = 'tree-photos' and (storage.foldername(name))[1] = auth.uid()::text);

create policy "owner delete photos" on storage.objects for delete to authenticated
  using (bucket_id = 'tree-photos' and (storage.foldername(name))[1] = auth.uid()::text);

-- 5. Limits (added after the security audit)
--    Photos: JPEG only, max 2 MB each (the app shrinks photos to ~1024px, usually well under 500 KB).
update storage.buckets
set file_size_limit = 2097152,
    allowed_mime_types = array['image/jpeg']
where id = 'tree-photos';

--    Trees: keep titles, letters and photo lists to a sensible size.
alter table public.trees drop constraint if exists trees_title_len;
alter table public.trees drop constraint if exists trees_letter_len;
alter table public.trees drop constraint if exists trees_photos_len;
alter table public.trees add constraint trees_title_len  check (char_length(title) <= 100);
alter table public.trees add constraint trees_letter_len check (char_length(letter) <= 5000);
alter table public.trees add constraint trees_photos_len check (jsonb_typeof(photos) = 'array' and jsonb_array_length(photos) <= 200);
