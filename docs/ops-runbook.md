# Ops Runbook — Running the Club (for Ben & Will)

Everything here happens in the **Supabase dashboard** (supabase.com → BDubs project). No code needed.

## Check the moderation queue (weekly, or when a report push comes in)
Table Editor → run the saved view: SQL editor → `select * from moderation_queue;`
- A story with 3+ reports is already auto-hidden. Look at it (Storage → spot-stories → the path), decide: leave hidden, or delete the row entirely.
- Reports on profiles/messages: look at the member, use judgment. Moderate dangers, not vibes.

## Check pattern flags (weekly — quietly important)
SQL editor → `select * from moderation_pattern_flags;`
This lists captains where 3+ different riders bailed early ("Dock Me") in 90 days. Nobody accused anyone — the data noticed. Look into it like a human: talk to people you trust on the lake. If it smells bad, ban (below).

## Ban somebody
Table Editor → `profiles` → find them → set `is_banned` = true. They vanish from every map, list, and match instantly. They see "account unavailable."

## Add or edit a business pin (this is the ad business)
Table Editor → `business_pins` → Insert row:
- `lake_id`: copy from the `lakes` table (Hartwell row)
- `name`, `category` (`gas_dock` / `marina` / `restaurant` / `service`), `lat`, `lng`, `blurb`, `phone`, `link_url`
- `active` = true to show, false to pause (nonpaying advertiser? flip it off)
Invoice them however you like — the app doesn't touch money.

## Tune the knobs
Table Editor → `config` — auto-dock timers, help widen/expire minutes, green-pin window, report threshold. Changes apply on the next cron tick, no deploy.

## The scoreboard
SQL editor → run the queries in `docs/metrics.sql`. The one that matters: simultaneous live sessions on a Saturday afternoon. 15 = the benchmark.

## Something's broken
- Pins frozen for everyone → Database → check `cron.job` ran (`select * from cron.job_run_details order by start_time desc limit 10;`)
- Pushes not arriving → SQL: `select count(*) from push_queue where sent_at is null;` — if it's piling up, the push-drain cron isn't scheduled or CRON_SECRET mismatch.
- A user can't sign up → is their email really .edu? Check Auth → Users for the attempt.

