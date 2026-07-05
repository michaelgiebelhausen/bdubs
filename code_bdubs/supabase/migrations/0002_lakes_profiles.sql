-- BDubs migration 0002: lakes, profiles, profile_photos (PRD § Data Model)
-- Deviation from PRD DDL: display_name/class_year are NULLABLE because the
-- auth trigger creates a stub row at signup; onboarding completes them.
-- "Onboarding incomplete" in the app = display_name IS NULL OR class_year IS NULL.

create table lakes (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  slug text unique not null,
  center geography(Point,4326) not null,
  bounds geography(Polygon,4326),
  created_at timestamptz not null default now()
);

create table profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text check (char_length(display_name) between 2 and 40),
  school_name text not null default '',
  email_domain text not null check (email_domain like '%.edu'),
  class_year smallint check (class_year between 2015 and 2040),
  bio text check (char_length(bio) <= 280),
  boat_name text,
  boat_desc text,
  home_lake_id uuid references lakes(id),
  expo_push_token text,
  rep_count int not null default 0,
  tos_version_accepted text,
  is_banned boolean not null default false,
  created_at timestamptz not null default now()
);

create table profile_photos (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null references profiles(id) on delete cascade,
  storage_path text not null,
  is_boat boolean not null default false,
  sort_order smallint not null default 0,
  created_at timestamptz not null default now()
);

-- Stub profile on signup. The email_domain CHECK is the database-level .edu gate:
-- a non-.edu email makes this trigger fail, which aborts the signup entirely.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer set search_path = public
as $$
begin
  insert into public.profiles (id, email_domain, home_lake_id)
  values (
    new.id,
    lower(split_part(new.email, '@', 2)),
    (select id from public.lakes where slug = 'hartwell')
  );
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Seed the launch lake. Center + rough bounding polygon; refined in TASK-066.
insert into lakes (name, slug, center, bounds) values (
  'Lake Hartwell',
  'hartwell',
  ST_GeogFromText('SRID=4326;POINT(-82.8563 34.4531)'),
  ST_GeogFromText('SRID=4326;POLYGON((-83.05 34.30, -82.60 34.30, -82.60 34.75, -83.05 34.75, -83.05 34.30))')
);
