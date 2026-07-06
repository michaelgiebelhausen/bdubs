-- BDubs migration 0010: fix the shared location trigger.
-- sync_session_location() sets location_updated_at, which only the `sessions`
-- table has. The other geo tables (help_requests, spot_stories, hazards,
-- business_pins) reused it by mistake and blow up on insert. Split it: a plain
-- sync_location() that only maintains the geography column, used everywhere
-- except sessions.

create or replace function public.sync_location()
returns trigger language plpgsql as $$
begin
  if new.lat is not null and new.lng is not null then
    new.location := ST_SetSRID(ST_MakePoint(new.lng, new.lat), 4326)::geography;
  end if;
  return new;
end;
$$;

-- Re-point the four non-session triggers onto the plain function.
drop trigger if exists help_sync_location on help_requests;
create trigger help_sync_location
  before insert or update of lat, lng on help_requests
  for each row execute function public.sync_location();

drop trigger if exists stories_sync_location on spot_stories;
create trigger stories_sync_location
  before insert or update of lat, lng on spot_stories
  for each row execute function public.sync_location();

drop trigger if exists hazards_sync_location on hazards;
create trigger hazards_sync_location
  before insert or update of lat, lng on hazards
  for each row execute function public.sync_location();

drop trigger if exists business_sync_location on business_pins;
create trigger business_sync_location
  before insert or update of lat, lng on business_pins
  for each row execute function public.sync_location();

-- sessions keeps sync_session_location() (it needs location_updated_at). No change there.
