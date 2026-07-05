-- BDubs migration 0001: extensions + core enums (PRD § Data Model)
-- Applied via `supabase db push`.
create extension if not exists postgis;

create type visibility_t as enum ('stealth','squads','all_in');
create type intent_t     as enum ('none','looking_for_crew','looking_for_ride','sober_captain');
create type help_type_t  as enum ('tow','gas','mechanical','crew_pickup','sober_driver','dock_me','other');
create type help_status_t as enum ('open_squads','open_lake','claimed','completed','confirmed','cancelled','expired');
create type ride_status_t as enum ('pending','accepted','declined','cancelled','completed');
create type cooler_t     as enum ('tow','wrench','gas','shuttle','dd','scout');

-- Tunable thresholds (PRD Open Questions 3/4/5) — edited via dashboard, read by crons/functions
create table config (
  key text primary key,
  value jsonb not null,
  updated_at timestamptz not null default now()
);
insert into config (key, value) values
  ('auto_dock_stale_minutes',      '30'),
  ('auto_dock_stationary_minutes', '20'),
  ('cluster_radius_m',             '150'),
  ('green_pin_window_hours',       '3'),
  ('help_widen_minutes',           '3'),
  ('help_expire_minutes',          '60'),
  ('story_gps_gate_m',             '500'),
  ('report_autohide_threshold',    '3');
alter table config enable row level security;
create policy config_read on config for select to authenticated using (true);
