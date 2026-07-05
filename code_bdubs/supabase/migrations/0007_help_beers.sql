-- BDubs migration 0007: the safety net — help requests, beers, rep, match chat
-- (TASK-026), plus housekeeping v2 (widen + expire, TASK-028/037).

create table help_requests (
  id uuid primary key default gen_random_uuid(),
  requester_id uuid not null references profiles(id),
  lake_id uuid not null references lakes(id),
  type help_type_t not null,
  note text check (char_length(note) <= 200),
  lat double precision not null,
  lng double precision not null,
  location geography(Point,4326),
  status help_status_t not null default 'open_squads',
  trip_id uuid,
  claimed_by uuid references profiles(id),
  claimed_at timestamptz,
  completed_at timestamptz,
  confirmed_at timestamptz,
  created_at timestamptz not null default now()
);

-- One open request per member (FR-007), enforced by the database.
create unique index one_open_request on help_requests(requester_id)
  where status in ('open_squads','open_lake','claimed','completed');
create index help_open on help_requests(lake_id, status)
  where status in ('open_squads','open_lake','claimed');

create trigger help_sync_location
  before insert or update of lat, lng on help_requests
  for each row execute function public.sync_session_location();

alter publication supabase_realtime add table help_requests;

-- Beers: append-only ledger; idempotent minting via the unique constraint.
create table beer_awards (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null references profiles(id) on delete cascade,
  cooler cooler_t not null,
  amount smallint not null check (amount > 0),
  source_type text not null,
  source_id uuid not null,
  created_at timestamptz not null default now(),
  unique (source_type, source_id, profile_id)
);
create index beer_awards_profile on beer_awards(profile_id, cooler);

create table rep_vouches (
  id uuid primary key default gen_random_uuid(),
  from_profile uuid not null references profiles(id),
  to_profile uuid not null references profiles(id),
  help_request_id uuid not null unique references help_requests(id),
  created_at timestamptz not null default now()
);

create table match_messages (
  id uuid primary key default gen_random_uuid(),
  context_type text not null check (context_type in ('help','ride')),
  context_id uuid not null,
  sender_id uuid not null references profiles(id),
  body text not null check (char_length(body) <= 500),
  created_at timestamptz not null default now()
);
create index msgs_context on match_messages(context_type, context_id, created_at);
alter publication supabase_realtime add table match_messages;

-- ---------------- RLS ----------------
alter table help_requests enable row level security;
alter table beer_awards enable row level security;
alter table rep_vouches enable row level security;
alter table match_messages enable row level security;

-- Location on the request row IS the stealth override, by design (FR-007.3).
create policy help_read on help_requests for select to authenticated
  using (
    requester_id = auth.uid()
    or claimed_by = auth.uid()
    or (
      status in ('open_squads','open_lake','claimed')
      and not is_blocked(auth.uid(), requester_id)
    )
  );
-- All mutations flow through edge functions (service role); no client write policies.

create policy beers_read on beer_awards for select to authenticated using (true);
create policy vouches_read on rep_vouches for select to authenticated using (true);

-- v1 participant check: help contexts only; 0008 replaces this to add rides.
create or replace function public.is_match_participant(p_type text, p_id uuid, p_user uuid)
returns boolean language plpgsql stable security definer set search_path = public as $$
begin
  if p_type = 'help' then
    return exists (
      select 1 from help_requests
      where id = p_id and (requester_id = p_user or claimed_by = p_user)
    );
  end if;
  return false;
end;
$$;

create policy msgs_read on match_messages for select to authenticated
  using (is_match_participant(context_type, context_id, auth.uid()));
create policy msgs_insert on match_messages for insert to authenticated
  with check (sender_id = auth.uid() and is_match_participant(context_type, context_id, auth.uid()));

-- ---------------- Confirm: the one-tap close-out (FR-010) ----------------
-- Atomic: sets confirmed_at, mints beers by type→cooler map, records the vouch,
-- bumps rep_count. Idempotent via the unique constraints.
create or replace function public.confirm_help(p_request uuid)
returns jsonb language plpgsql security definer set search_path = public as $$
declare
  r help_requests%rowtype;
  v_cooler cooler_t;
  v_amount smallint;
begin
  select * into r from help_requests where id = p_request;
  if r.id is null or r.requester_id <> auth.uid() then
    raise exception 'NOT_YOUR_REQUEST';
  end if;
  if r.claimed_by is null or r.status not in ('claimed','completed') then
    raise exception 'NOT_CONFIRMABLE';
  end if;

  -- type → cooler map (product-spec §10.2; hazard=6 and story=1 live elsewhere)
  select case r.type
    when 'tow' then 'tow'::cooler_t
    when 'mechanical' then 'wrench'::cooler_t
    when 'gas' then 'gas'::cooler_t
    when 'sober_driver' then 'dd'::cooler_t
    else 'shuttle'::cooler_t
  end into v_cooler;
  select case r.type
    when 'tow' then 24 when 'mechanical' then 48 when 'gas' then 24
    when 'sober_driver' then 24 else 12
  end into v_amount;

  update help_requests set status = 'confirmed', confirmed_at = now() where id = p_request;

  insert into beer_awards (profile_id, cooler, amount, source_type, source_id)
  values (r.claimed_by, v_cooler, v_amount, 'help_request', p_request)
  on conflict do nothing;

  insert into rep_vouches (from_profile, to_profile, help_request_id)
  values (auth.uid(), r.claimed_by, p_request)
  on conflict do nothing;

  update profiles set rep_count = rep_count + 1 where id = r.claimed_by
    and not exists (
      select 1 from rep_vouches v where v.help_request_id = p_request and v.created_at < now() - interval '1 second'
    );

  return jsonb_build_object('cooler', v_cooler, 'amount', v_amount, 'helper', r.claimed_by);
end;
$$;

-- ---------------- Housekeeping v2: widen + expire ----------------
create or replace function public.run_housekeeping()
returns jsonb language plpgsql security definer set search_path = public as $$
declare
  v_stale int := config_int('auto_dock_stale_minutes', 30);
  v_stationary int := config_int('auto_dock_stationary_minutes', 20);
  v_widen int := config_int('help_widen_minutes', 3);
  v_expire int := config_int('help_expire_minutes', 60);
  v_docked_stale int; v_docked_land int; v_widened int; v_expired int;
begin
  with docked as (
    update sessions
    set ended_at = now(), end_reason = 'auto_stale'
    where ended_at is null
      and coalesce(location_updated_at, started_at) < now() - make_interval(mins => v_stale)
    returning 1
  ) select count(*) into v_docked_stale from docked;

  with docked as (
    update sessions s
    set ended_at = now(), end_reason = 'auto_stationary'
    from lakes l
    where s.ended_at is null and s.lake_id = l.id and l.bounds is not null
      and s.location is not null and not ST_Intersects(s.location, l.bounds)
      and coalesce(s.location_updated_at, s.started_at) < now() - make_interval(mins => v_stationary)
    returning 1
  ) select count(*) into v_docked_land from docked;

  -- Tiered widening (FR-008): squads-only requests open to the lake after N min,
  -- and every live member with a push token gets pinged via the queue.
  with widened as (
    update help_requests
    set status = 'open_lake'
    where status = 'open_squads'
      and created_at < now() - make_interval(mins => v_widen)
    returning id, lake_id, requester_id, type
  ), queued as (
    insert into push_queue (expo_token, title, body, data)
    select p.expo_push_token,
           'Somebody on the lake needs help',
           initcap(replace(w.type::text, '_', ' ')) || ' — can you get to them?',
           jsonb_build_object('url', '/help/' || w.id)
    from widened w
    join sessions s on s.lake_id = w.lake_id and s.ended_at is null
    join profiles p on p.id = s.profile_id
    where p.expo_push_token is not null
      and p.id <> w.requester_id
      and not is_blocked(p.id, w.requester_id)
    returning 1
  )
  select count(*) into v_widened from widened;

  with expired as (
    update help_requests
    set status = 'expired'
    where status in ('open_squads','open_lake')
      and created_at < now() - make_interval(mins => v_expire)
    returning 1
  ) select count(*) into v_expired from expired;

  return jsonb_build_object(
    'docked_stale', v_docked_stale, 'docked_land', v_docked_land,
    'widened', v_widened, 'expired', v_expired
  );
end;
$$;
