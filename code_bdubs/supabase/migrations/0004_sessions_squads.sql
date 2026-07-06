-- BDubs migration 0004: squads + live sessions (TASK-013).
-- Positions are stored as lat/lng doubles for the client AND synced to a
-- PostGIS geography column (trigger) for radius queries — best of both.

create extension if not exists pgcrypto;

create table squads (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 2 and 40),
  created_by uuid not null references profiles(id),
  invite_code text unique not null default encode(extensions.gen_random_bytes(6), 'hex'),
  created_at timestamptz not null default now()
);

create table squad_members (
  squad_id uuid not null references squads(id) on delete cascade,
  profile_id uuid not null references profiles(id) on delete cascade,
  joined_at timestamptz not null default now(),
  primary key (squad_id, profile_id)
);
-- Soft cap 25 enforced in join_squad(); display warning in app.

create table sessions (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null references profiles(id) on delete cascade,
  lake_id uuid not null references lakes(id),
  visibility visibility_t not null default 'all_in',
  intent intent_t not null default 'none',
  seats_available smallint check (seats_available between 0 and 20),
  lat double precision,
  lng double precision,
  location geography(Point,4326),
  location_updated_at timestamptz,
  started_at timestamptz not null default now(),
  ended_at timestamptz,
  end_reason text
);

create unique index one_live_session on sessions(profile_id) where ended_at is null;
create index sessions_live_lake on sessions(lake_id) where ended_at is null;
create index sessions_location_gix on sessions using gist(location);

create or replace function public.sync_session_location()
returns trigger language plpgsql as $$
begin
  if new.lat is not null and new.lng is not null then
    new.location := ST_SetSRID(ST_MakePoint(new.lng, new.lat), 4326)::geography;
    new.location_updated_at := now();
  end if;
  return new;
end;
$$;

create trigger sessions_sync_location
  before insert or update of lat, lng on sessions
  for each row execute function public.sync_session_location();

-- Realtime for live pins (FR-005)
alter publication supabase_realtime add table sessions;
