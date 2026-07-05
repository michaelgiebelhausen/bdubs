-- BDubs migration 0003: RLS for identity tables + storage buckets + block helper.

-- Block helper used by nearly every later policy (FR-024). Defined once, early.
create table blocks (
  blocker_id uuid not null references profiles(id) on delete cascade,
  blocked_id uuid not null references profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (blocker_id, blocked_id)
);

create or replace function public.is_blocked(a uuid, b uuid)
returns boolean
language sql stable security definer set search_path = public
as $$
  select exists (
    select 1 from blocks
    where (blocker_id = a and blocked_id = b)
       or (blocker_id = b and blocked_id = a)
  );
$$;

alter table lakes enable row level security;
alter table profiles enable row level security;
alter table profile_photos enable row level security;
alter table blocks enable row level security;

create policy lakes_read on lakes for select to authenticated using (true);

-- Profiles are public within the club (PRD § Client Data Access), except banned
-- accounts and blocked pairs.
create policy profiles_read on profiles for select to authenticated
  using (is_banned = false and not is_blocked(auth.uid(), id));
create policy profiles_update_own on profiles for update to authenticated
  using (auth.uid() = id) with check (auth.uid() = id);

create policy photos_read on profile_photos for select to authenticated
  using (not is_blocked(auth.uid(), profile_id));
create policy photos_insert_own on profile_photos for insert to authenticated
  with check (auth.uid() = profile_id);
create policy photos_update_own on profile_photos for update to authenticated
  using (auth.uid() = profile_id);
create policy photos_delete_own on profile_photos for delete to authenticated
  using (auth.uid() = profile_id);

create policy blocks_read_own on blocks for select to authenticated
  using (auth.uid() = blocker_id);
create policy blocks_insert_own on blocks for insert to authenticated
  with check (auth.uid() = blocker_id and blocker_id <> blocked_id);
create policy blocks_delete_own on blocks for delete to authenticated
  using (auth.uid() = blocker_id);

-- Private storage buckets; reads happen via signed URLs (PRD § Security).
insert into storage.buckets (id, name, public) values
  ('profile-photos', 'profile-photos', false),
  ('spot-stories', 'spot-stories', false)
on conflict (id) do nothing;

-- Object keys are '{profile_id}/{uuid}.jpg' — first folder must be the owner.
create policy storage_photos_write on storage.objects for insert to authenticated
  with check (bucket_id = 'profile-photos' and (storage.foldername(name))[1] = auth.uid()::text);
create policy storage_photos_delete on storage.objects for delete to authenticated
  using (bucket_id = 'profile-photos' and (storage.foldername(name))[1] = auth.uid()::text);
create policy storage_photos_read on storage.objects for select to authenticated
  using (bucket_id = 'profile-photos');
create policy storage_stories_write on storage.objects for insert to authenticated
  with check (bucket_id = 'spot-stories' and (storage.foldername(name))[1] = auth.uid()::text);
create policy storage_stories_read on storage.objects for select to authenticated
  using (bucket_id = 'spot-stories');
