-- BDubs migration 0008: ride matching + trips + pattern detection (TASK-038/039/045).

create table ride_requests (
  id uuid primary key default gen_random_uuid(),
  rider_id uuid not null references profiles(id),
  captain_session_id uuid not null references sessions(id),
  group_size smallint not null default 1 check (group_size between 1 and 6),
  status ride_status_t not null default 'pending',
  created_at timestamptz not null default now(),
  responded_at timestamptz
);

create table trips (
  id uuid primary key default gen_random_uuid(),
  rider_id uuid not null references profiles(id),
  captain_id uuid not null references profiles(id),
  ride_request_id uuid references ride_requests(id),
  watcher_profile_id uuid references profiles(id),
  boarded_at timestamptz not null default now(),
  ended_at timestamptz,
  dock_me_at timestamptz
);
create index trips_captain_dockme on trips(captain_id) where dock_me_at is not null;

-- Default trip-watcher lives on the profile (FR-012, default-on).
alter table profiles add column default_watcher_id uuid references profiles(id);

alter table ride_requests enable row level security;
alter table trips enable row level security;

-- Riders see their own requests; captains see requests against THEIR sessions.
-- Captains can NEVER browse ride-seekers — there is deliberately no policy
-- (and no view) exposing looking_for_ride sessions individually (FR-015).
create or replace function public.owns_session(p_session uuid, p_user uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from sessions where id = p_session and profile_id = p_user);
$$;

create policy rides_read on ride_requests for select to authenticated
  using (rider_id = auth.uid() or owns_session(captain_session_id, auth.uid()));
create policy rides_insert_rider on ride_requests for insert to authenticated
  with check (
    rider_id = auth.uid()
    and exists (
      select 1 from sessions s
      where s.id = captain_session_id
        and s.ended_at is null
        and s.intent = 'looking_for_crew'
        and s.profile_id <> auth.uid()
        and not is_blocked(auth.uid(), s.profile_id)
    )
  );
-- Responses (accept/decline) go through the respond-ride edge function.

create policy trips_read on trips for select to authenticated
  using (rider_id = auth.uid() or captain_id = auth.uid() or watcher_profile_id = auth.uid());
create policy trips_update_parties on trips for update to authenticated
  using (rider_id = auth.uid() or captain_id = auth.uid())
  with check (rider_id = auth.uid() or captain_id = auth.uid());
-- Trip creation is service-role only (respond-ride).

alter publication supabase_realtime add table ride_requests;
alter publication supabase_realtime add table trips;

-- Match chat v2: help AND ride participants (replaces 0007 v1).
create or replace function public.is_match_participant(p_type text, p_id uuid, p_user uuid)
returns boolean language plpgsql stable security definer set search_path = public as $$
begin
  if p_type = 'help' then
    return exists (
      select 1 from help_requests
      where id = p_id and (requester_id = p_user or claimed_by = p_user)
    );
  elsif p_type = 'ride' then
    return exists (
      select 1 from ride_requests r
      join sessions s on s.id = r.captain_session_id
      where r.id = p_id and r.status = 'accepted'
        and (r.rider_id = p_user or s.profile_id = p_user)
    );
  end if;
  return false;
end;
$$;

-- Ride-seekers as COUNTS at locations only — never identities (TASK-039).
create or replace function public.seeker_counts_for_lake(p_lake uuid)
returns table (cluster_lat double precision, cluster_lng double precision, seeker_count bigint)
language sql stable security definer set search_path = public as $$
  select round(lat::numeric, 3)::double precision as cluster_lat,
         round(lng::numeric, 3)::double precision as cluster_lng,
         count(*) as seeker_count
  from sessions
  where lake_id = p_lake and ended_at is null
    and intent = 'looking_for_ride' and lat is not null
  group by 1, 2;
$$;

-- Pattern detection (TASK-045): founder-eyes-only, no client policy at all.
create table pattern_flags (
  id uuid primary key default gen_random_uuid(),
  captain_id uuid not null references profiles(id),
  reason text not null,
  evidence jsonb not null default '{}',
  created_at timestamptz not null default now()
);
alter table pattern_flags enable row level security;

-- Nightly: captains with dock_me exits from ≥3 DISTINCT riders in 90 days.
-- Schedule: select cron.schedule('bdubs-pattern-scan', '15 8 * * *', $$select public.run_pattern_scan()$$);
create or replace function public.run_pattern_scan()
returns int language plpgsql security definer set search_path = public as $$
declare v_flagged int;
begin
  with candidates as (
    select captain_id, count(distinct rider_id) as riders,
           jsonb_agg(jsonb_build_object('trip', id, 'rider', rider_id, 'at', dock_me_at)) as ev
    from trips
    where dock_me_at is not null and dock_me_at > now() - interval '90 days'
    group by captain_id
    having count(distinct rider_id) >= 3
  ), inserted as (
    insert into pattern_flags (captain_id, reason, evidence)
    select c.captain_id, 'dock_me_pattern: ' || c.riders || ' distinct riders/90d', c.ev
    from candidates c
    where not exists (
      select 1 from pattern_flags f
      where f.captain_id = c.captain_id and f.created_at > now() - interval '7 days'
    )
    returning 1
  )
  select count(*) into v_flagged from inserted;
  return v_flagged;
end;
$$;

-- Founder review views (surface in the Supabase dashboard; service-role only).
create or replace view moderation_pattern_flags as
  select f.*, p.display_name, p.school_name
  from pattern_flags f join profiles p on p.id = f.captain_id;
