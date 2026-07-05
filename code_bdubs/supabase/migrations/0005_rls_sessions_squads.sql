-- BDubs migration 0005: RLS for sessions + squads (TASK-014).
-- THE most important policy in the app: visibility is enforced HERE, not in
-- client code. A client bug must never leak a stealth pin (design principle 7).

-- Security-definer helpers avoid RLS recursion on self-referencing checks.
create or replace function public.shared_squad(a uuid, b uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (
    select 1
    from squad_members m1
    join squad_members m2 on m1.squad_id = m2.squad_id
    where m1.profile_id = a and m2.profile_id = b
  );
$$;

create or replace function public.is_squad_member(s uuid, u uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from squad_members where squad_id = s and profile_id = u);
$$;

alter table squads enable row level security;
alter table squad_members enable row level security;
alter table sessions enable row level security;

-- Squads: members (and the creator, pre-join) can read; anyone can create.
create policy squads_read on squads for select to authenticated
  using (is_squad_member(id, auth.uid()) or created_by = auth.uid());
create policy squads_insert on squads for insert to authenticated
  with check (created_by = auth.uid());

create policy squad_members_read on squad_members for select to authenticated
  using (is_squad_member(squad_id, auth.uid()));
create policy squad_members_insert_self on squad_members for insert to authenticated
  with check (profile_id = auth.uid());
create policy squad_members_delete_self on squad_members for delete to authenticated
  using (profile_id = auth.uid());

-- Sessions: the two-switch visibility model (FR-004), blocked pairs invisible,
-- banned members invisible. Client adds lake_id filters; privacy lives here.
create policy sessions_read on sessions for select to authenticated
  using (
    ended_at is null
    and not is_blocked(auth.uid(), profile_id)
    and not exists (select 1 from profiles p where p.id = profile_id and p.is_banned)
    and (
      profile_id = auth.uid()
      or visibility = 'all_in'
      or (visibility = 'squads' and shared_squad(auth.uid(), profile_id))
    )
  );
create policy sessions_insert_own on sessions for insert to authenticated
  with check (profile_id = auth.uid());
create policy sessions_update_own on sessions for update to authenticated
  using (profile_id = auth.uid()) with check (profile_id = auth.uid());

-- Invite-code preview + join (TASK-020). SECURITY DEFINER so non-members can
-- resolve a code without a squads read policy hole.
create or replace function public.squad_preview(p_invite_code text)
returns table (id uuid, name text, member_count bigint)
language sql stable security definer set search_path = public as $$
  select s.id, s.name, count(m.profile_id)
  from squads s
  left join squad_members m on m.squad_id = s.id
  where s.invite_code = p_invite_code
  group by s.id, s.name;
$$;

create or replace function public.join_squad(p_invite_code text)
returns uuid language plpgsql security definer set search_path = public as $$
declare
  v_squad uuid;
  v_count int;
begin
  select id into v_squad from squads where invite_code = p_invite_code;
  if v_squad is null then
    raise exception 'SQUAD_NOT_FOUND';
  end if;
  select count(*) into v_count from squad_members where squad_id = v_squad;
  if v_count >= 25 then
    raise exception 'SQUAD_FULL';
  end if;
  insert into squad_members (squad_id, profile_id)
  values (v_squad, auth.uid())
  on conflict do nothing;
  return v_squad;
end;
$$;

-- Mutual-squadmate count for ride-matching social proof (FR-015).
create or replace function public.mutual_squad_count(p_other uuid)
returns int language sql stable security definer set search_path = public as $$
  select count(distinct m1.squad_id)::int
  from squad_members m1
  join squad_members m2 on m1.squad_id = m2.squad_id
  where m1.profile_id = auth.uid() and m2.profile_id = p_other;
$$;
