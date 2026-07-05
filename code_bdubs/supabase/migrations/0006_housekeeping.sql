-- BDubs migration 0006: housekeeping v1 — auto-dock + push queue (TASK-024).
-- run_housekeeping() is extended by later migrations (create or replace).

-- Cron-driven pushes go through a queue; cron-housekeeping edge function drains it.
create table push_queue (
  id uuid primary key default gen_random_uuid(),
  expo_token text not null,
  title text not null,
  body text not null,
  data jsonb not null default '{}',
  created_at timestamptz not null default now(),
  sent_at timestamptz
);
alter table push_queue enable row level security;
-- No client policies at all: service-role only.

create or replace function public.config_int(p_key text, p_default int)
returns int language sql stable as $$
  select coalesce((select (value)::text::int from config where key = p_key), p_default);
$$;

create or replace function public.run_housekeeping()
returns jsonb language plpgsql security definer set search_path = public as $$
declare
  v_stale int := config_int('auto_dock_stale_minutes', 30);
  v_stationary int := config_int('auto_dock_stationary_minutes', 20);
  v_docked_stale int;
  v_docked_land int;
begin
  -- Auto-dock: no beacon for too long (phone died, app killed, drove home).
  with docked as (
    update sessions
    set ended_at = now(), end_reason = 'auto_stale'
    where ended_at is null
      and coalesce(location_updated_at, started_at) < now() - make_interval(mins => v_stale)
    returning 1
  )
  select count(*) into v_docked_stale from docked;

  -- Auto-dock: stationary OUTSIDE the lake bounds (on land) for too long.
  with docked as (
    update sessions s
    set ended_at = now(), end_reason = 'auto_stationary'
    from lakes l
    where s.ended_at is null
      and s.lake_id = l.id
      and l.bounds is not null
      and s.location is not null
      and not ST_Intersects(s.location, l.bounds)
      and coalesce(s.location_updated_at, s.started_at) < now() - make_interval(mins => v_stationary)
    returning 1
  )
  select count(*) into v_docked_land from docked;

  return jsonb_build_object(
    'docked_stale', v_docked_stale,
    'docked_land', v_docked_land
  );
end;
$$;

-- SCHEDULING (run once in the SQL editor after enabling pg_cron in the dashboard):
--   select cron.schedule('bdubs-housekeeping-db', '*/5 * * * *', $$select public.run_housekeeping()$$);
-- And to drain the push queue via the edge function (needs pg_net + your project ref + CRON_SECRET):
--   select cron.schedule('bdubs-housekeeping-push', '* * * * *', $$
--     select net.http_post(
--       url := 'https://YOUR-PROJECT-REF.supabase.co/functions/v1/cron-housekeeping',
--       headers := jsonb_build_object('x-cron-secret', 'YOUR_CRON_SECRET', 'Content-Type', 'application/json'),
--       body := '{}'::jsonb
--     )
--   $$);
