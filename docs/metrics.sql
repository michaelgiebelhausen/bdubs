-- BDubs beta metrics (TASK-073) — run in the Supabase SQL editor.
-- Matches product-vision.md § Success Metrics.

-- THE SCOREBOARD: simultaneous live sessions right now (benchmark: 15 on a Saturday)
select count(*) as live_right_now
from sessions where ended_at is null;

-- Peak simultaneous sessions per day (approximation: sessions overlapping each hour)
select date_trunc('day', started_at) as day, count(*) as sessions_started
from sessions group by 1 order by 1 desc limit 14;

-- Weekly active members (any session in the last 7 days) vs total members
select
  (select count(distinct profile_id) from sessions where started_at > now() - interval '7 days') as weekly_active,
  (select count(*) from profiles where is_banned = false) as total_members;

-- Rescue loop health: claim rate + median time-to-claim (benchmark: >80%, <10 min)
select
  count(*) filter (where claimed_at is not null)::float / nullif(count(*), 0) as claim_rate,
  percentile_cont(0.5) within group (order by extract(epoch from (claimed_at - created_at)) / 60)
    filter (where claimed_at is not null) as median_minutes_to_claim
from help_requests
where type <> 'dock_me' and status not in ('cancelled');

-- THE NORTH STAR: organic stranger rescues (helper and helped share NO squad)
select h.id, h.type, h.confirmed_at
from help_requests h
where h.status = 'confirmed'
  and not shared_squad(h.requester_id, h.claimed_by);

-- Scene health: stories per day (benchmark: 10+ on a green weekend day)
select date_trunc('day', created_at) as day, count(*) as stories
from spot_stories group by 1 order by 1 desc limit 14;

-- Squads: count + average size
select count(*) as squads, avg(m.n)::numeric(4,1) as avg_size
from squads s join (select squad_id, count(*) n from squad_members group by 1) m on m.squad_id = s.id;

-- Ride matching: requests + acceptance per week
select date_trunc('week', created_at) as week,
       count(*) as requests,
       count(*) filter (where status = 'accepted') as accepted
from ride_requests group by 1 order by 1 desc;

-- Beers economy: totals by cooler
select cooler, sum(amount) as beers from beer_awards group by cooler order by beers desc;
