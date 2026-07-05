# BDubs — Go-Live Handoff

The entire MVP codebase is built (all 6 roadmap phases), typechecks clean, and lints clean. What's left is the wiring only a human with account access can do. Work top to bottom — each step unblocks the next. Budget: ~2 hours of clicking.

## 1. Supabase (≈30 min)

The app expects the schema in `code_bdubs/supabase/migrations/` (9 files, in order) and the 10 edge functions in `code_bdubs/supabase/functions/`.

1. Dashboard → your **BDubs** project → copy the **project ref** (the `abcdefgh` in `https://abcdefgh.supabase.co`) and the **anon key** (Settings → API).
2. Get a personal access token: https://supabase.com/dashboard/account/tokens
3. In a terminal:
   ```
   cd code_bdubs
   npx supabase login          # paste the access token
   npx supabase link --project-ref YOUR_REF    # uses the DB password from .env.local
   npx supabase db push        # applies all 9 migrations
   npx supabase functions deploy validate-signup request-help claim-help complete-help confirm-help post-story respond-ride report-content delete-account cron-housekeeping
   npx supabase secrets set CRON_SECRET=$(openssl rand -hex 24)   # or any long random string
   psql? no — dashboard SQL editor: run supabase/seed.sql          # business pins (fix PLACEHOLDER coords!)
   ```
4. Dashboard → Database → Extensions → enable **pg_cron** (and **pg_net** if you want the push-drain cron).
5. SQL editor → run the `cron.schedule(...)` statements from the comments at the bottom of migrations `0006`, `0008`, and `0009` (housekeeping every 5 min, push drain every 1 min, pattern scan nightly, story expiry hourly). Replace `YOUR-PROJECT-REF` and `YOUR_CRON_SECRET`.
6. Auth → Providers → Email: make sure **Email OTP** is on and confirmations required.

## 2. Environment file (≈5 min)

Create `code_bdubs/.env` (gitignored) from `.env.example`:
```
EXPO_PUBLIC_SUPABASE_URL=https://YOUR_REF.supabase.co
EXPO_PUBLIC_SUPABASE_ANON_KEY=eyJ...
EXPO_PUBLIC_MAPBOX_PUBLIC_TOKEN=pk....          # step 3
```
Note: your existing `.env.local` holds the DB password + an OpenRouter key. The OpenRouter key is **not used by the MVP** (no AI features in scope) — keep it for later.

## 3. Mapbox (≈15 min)

1. Create a free account at mapbox.com → Tokens.
2. Copy the **default public token** → `EXPO_PUBLIC_MAPBOX_PUBLIC_TOKEN` in `.env`.
3. Create a **secret download token** with the `DOWNLOADS:READ` scope → you'll add it as an EAS secret in step 4 (`MAPBOX_DOWNLOAD_TOKEN`).
4. (Optional, recommended) Mapbox Studio → new style from "Light" → recolor water `#BDE0EE`, land `#EDE6D6` per `docs/design.md § Map Style` → publish → put the style URL in `.env` as `EXPO_PUBLIC_MAPBOX_STYLE_URL`.

## 4. EAS build + TestFlight (≈45 min, mostly waiting)

Requires an Apple Developer account ($99/yr).
```
cd code_bdubs
npm install -g eas-cli && eas login
eas init                       # creates the EAS project id
eas secret:create --name MAPBOX_DOWNLOAD_TOKEN --value sk....
eas secret:create --name SENTRY_AUTH_TOKEN --value ...       # optional until you make a Sentry account
eas build --profile development --platform ios    # dev client for you + Ben + Will
eas build --profile preview --platform ios        # TestFlight build
eas submit --platform ios                          # → App Store Connect → TestFlight internal group
```
⚠️ **Expo Go will NOT work** — the Mapbox native SDK requires these custom builds. This is expected, not a bug.

## 5. Sentry (≈10 min, optional but recommended)

Create a free account → new React Native project → copy the DSN → `EXPO_PUBLIC_SENTRY_DSN` in `.env` + rebuild. PII scrubbing is already coded (`src/lib/sentry.ts`).

## 6. First smoke test (the fun part)

Two phones, both with the dev build + real `.edu` emails:
1. Both sign up, onboard, make a squad together (QR on the squad screen).
2. Both **Set Sail** — you should see each other's pins move within ~10s.
3. Phone A: **Need Help → Tow → Send it.** Phone B gets the push → claim → watch the pins converge → Done → Phone A taps 👍 → Phone B's Tow Cooler shows 24 beers.
4. Post a photo from a live session → the pin rings green on the other phone.
5. Then run the full on-water drill: `docs/beta-drill.md`.

## What I couldn't do without your accounts

- Link/push to the actual Supabase project (needs your access token — the DB password alone isn't enough for the CLI)
- Any EAS/Apple/TestFlight step, Mapbox account, Sentry account
- Real Hartwell coordinates for gas docks (seed.sql has PLACEHOLDER rows — Ben & Will fix)
- On-device testing (Mapbox needs a physical-device dev build)

## Known deferrals (deliberate, per the roadmap)

- Watermark compositing on share-out (FR-020, P2) — shares carry brand text for now
- Ride-seeker count bubbles on the map (counts RPC exists; map layer deferred)
- pgTAP RLS test suite + GitHub Actions CI (TASK-063/069) — worth doing before public launch
- Video stories, Android, depth layer — Phase 2 of the product, not the build

