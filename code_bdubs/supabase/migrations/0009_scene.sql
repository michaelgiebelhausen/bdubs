-- BDubs migration 0009: the scene — spot stories, hazards, business pins,
-- reports, leaderboard (TASK-047/048/053/054/055/056).

create table spot_stories (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null references profiles(id) on delete cascade,
  lake_id uuid not null references lakes(id),
  lat double precision not null,
  lng double precision not null,
  location geography(Point,4326),
  storage_path text not null,
  created_at timestamptz not null default now(),
  expires_at timestamptz not null default now() + interval '24 hours',
  hidden boolean not null default false,
  report_count smallint not null default 0
);
create index stories_lake_fresh on spot_stories(lake_id, created_at desc) where hidden = false;
create index stories_location_gix on spot_stories using gist(location);
create trigger stories_sync_location
  before insert or update of lat, lng on spot_stories
  for each row execute function public.sync_session_location();
alter publication supabase_realtime add table spot_stories;

create table hazards (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null references profiles(id),
  lake_id uuid not null references lakes(id),
  lat double precision not null,
  lng double precision not null,
  location geography(Point,4326),
  kind text not null check (kind in ('shallow','debris','rocks','other')),
  note text check (char_length(note) <= 140),
  created_at timestamptz not null default now()
);
create trigger hazards_sync_location
  before insert or update of lat, lng on hazards
  for each row execute function public.sync_session_location();

create table business_pins (
  id uuid primary key default gen_random_uuid(),
  lake_id uuid not null references lakes(id),
  name text not null,
  category text not null check (category in ('gas_dock','marina','restaurant','service')),
  lat double precision not null,
  lng double precision not null,
  location geography(Point,4326),
  blurb text check (char_length(blurb) <= 200),
  photo_path text,
  link_url text,
  phone text,
  active boolean not null default true,
  created_at timestamptz not null default now()
);
create trigger business_sync_location
  before insert or update of lat, lng on business_pins
  for each row execute function public.sync_session_location();

create table reports (
  id uuid primary key default gen_random_uuid(),
  reporter_id uuid not null references profiles(id),
  target_type text not null check (target_type in ('story','profile','message')),
  target_id uuid not null,
  reason text check (char_length(reason) <= 280),
  created_at timestamptz not null default now(),
  unique (reporter_id, target_type, target_id)
);

-- ---------------- RLS ----------------
alter table spot_stories enable row level security;
alter table hazards enable row level security;
alter table business_pins enable row level security;
alter table reports enable row level security;

create policy stories_read on spot_stories for select to authenticated
  using (hidden = false and expires_at > now() and not is_blocked(auth.uid(), profile_id));
-- Inserts go through the post-story edge function (GPS gate) — no client policy.

create policy hazards_read on hazards for select to authenticated using (true);
create policy hazards_insert on hazards for insert to authenticated
  with check (
    profile_id = auth.uid()
    and exists (select 1 from sessions where profile_id = auth.uid() and ended_at is null)
    and (select count(*) from hazards h where h.profile_id = auth.uid()
         and h.created_at > now() - interval '1 day') < 20
  );

create policy business_read on business_pins for select to authenticated using (active = true);
-- Dashboard-managed only: no client writes (FR-022).

create policy reports_insert on reports for insert to authenticated
  with check (reporter_id = auth.uid());

-- Hazard beers: 6 scout, minted by trigger (TASK-053).
create or replace function public.mint_hazard_beers()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into beer_awards (profile_id, cooler, amount, source_type, source_id)
  values (new.profile_id, 'scout', 6, 'hazard', new.id)
  on conflict do nothing;
  return new;
end;
$$;
create trigger hazards_mint after insert on hazards
  for each row execute function public.mint_hazard_beers();

-- GPS gate for stories (TASK-048): live session within N meters + inside lake.
create or replace function public.can_post_story(p_user uuid, p_lat double precision, p_lng double precision)
returns boolean language plpgsql stable security definer set search_path = public as $$
declare
  v_gate int := config_int('story_gps_gate_m', 500);
  v_point geography := ST_SetSRID(ST_MakePoint(p_lng, p_lat), 4326)::geography;
begin
  return exists (
    select 1
    from sessions s
    join lakes l on l.id = s.lake_id
    where s.profile_id = p_user and s.ended_at is null
      and s.location is not null
      and ST_DWithin(s.location, v_point, v_gate)
      and (l.bounds is null or ST_Intersects(v_point, l.bounds))
  );
end;
$$;

-- Leaderboard (TASK-055): top helpers by total beers on a lake, rep tiebreak.
create or replace function public.leaderboard_for_lake(p_lake uuid)
returns table (
  profile_id uuid, display_name text, class_year smallint, school_name text,
  total_beers bigint, rep_count int, top_cooler cooler_t
) language sql stable security definer set search_path = public as $$
  select p.id, p.display_name, p.class_year, p.school_name,
         coalesce(sum(b.amount), 0) as total_beers,
         p.rep_count,
         (select b2.cooler from beer_awards b2 where b2.profile_id = p.id
          group by b2.cooler order by sum(b2.amount) desc limit 1) as top_cooler
  from profiles p
  left join beer_awards b on b.profile_id = p.id
  where p.home_lake_id = p_lake and p.is_banned = false
  group by p.id
  having coalesce(sum(b.amount), 0) > 0
  order by total_beers desc, p.rep_count desc
  limit 100;
$$;

-- Founder moderation queue (dashboard-only view).
create or replace view moderation_queue as
  select r.*, p.display_name as reporter_name
  from reports r join profiles p on p.id = r.reporter_id
  order by r.created_at desc;

-- Housekeeping v3: + story expiry (rows; storage objects drained by the edge cron).
create or replace function public.expire_stories()
returns int language plpgsql security definer set search_path = public as $$
declare v int;
begin
  with gone as (delete from spot_stories where expires_at < now() returning 1)
  select count(*) into v from gone;
  return v;
end;
$$;
-- Schedule: select cron.schedule('bdubs-story-expiry', '30 * * * *', $$select public.expire_stories()$$);
