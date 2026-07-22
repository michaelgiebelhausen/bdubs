-- BDubs migration 0012: clear the three Security Advisor errors.
--
-- (1)(2) The founder-only moderation VIEWS run with the view owner's rights,
-- which bypasses RLS on the tables underneath, and the API roles could reach
-- them. Make them respect the caller's RLS AND revoke all API access — founders
-- read them from the dashboard SQL editor (privileged), never from the app.
alter view public.moderation_queue         set (security_invoker = on);
alter view public.moderation_pattern_flags set (security_invoker = on);
revoke all on public.moderation_queue         from anon, authenticated;
revoke all on public.moderation_pattern_flags from anon, authenticated;

-- (3) spatial_ref_sys is a PostGIS system table — the public EPSG coordinate
-- registry, identical in every PostGIS install, no user data. Enable RLS with a
-- public read policy so the advisor is satisfied and geo ops still work.
-- Guarded: if the table is extension-owned and we can't alter it, that's benign.
do $$
begin
  alter table public.spatial_ref_sys enable row level security;
  begin
    create policy spatial_ref_sys_read on public.spatial_ref_sys
      for select to anon, authenticated using (true);
  exception when duplicate_object then null;
  end;
exception when others then
  raise notice 'spatial_ref_sys RLS not applied (PostGIS-owned). Benign — public reference data only.';
end $$;
