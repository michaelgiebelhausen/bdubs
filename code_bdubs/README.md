# BDubs — the app

> Working title. A members-only live map for college boaters: find the party,
> get there, get back, and never be stranded alone.

**iOS · React Native + Expo (SDK 57) · Supabase (Postgres/PostGIS, Realtime, Edge Functions) · Mapbox**

## Docs (in `../docs/`)
- `product-spec.md` — the locked feature spec (authoritative)
- `prd.md` — technical blueprint; `product-roadmap.md` — the 74-task build plan
- `design.md` — design tokens ("Sun-Bleached Nautical Utility")
- `../HANDOFF.md` — **start here**: the go-live checklist

## Run it
```bash
npm install
cp .env.example .env          # fill in Supabase + Mapbox values (see HANDOFF.md)
npx expo prebuild
eas build --profile development --platform ios   # Mapbox needs a dev client — Expo Go will NOT work
npx expo start --dev-client
```

## Layout
- `src/app/` — Expo Router screens (`(auth)` gate, `(tabs)` map/squads/leaderboard/profile, `help/`, `ride/`, `story/`, `trip/`)
- `src/lib/` — supabase client, strings (ALL copy lives here), geo math, location beacon, photos, push, sentry
- `src/hooks/` — live session, lake pins, help requests, rides, scene, chat
- `supabase/migrations/` — 9 migrations, RLS-first (privacy rules live in the database)
- `supabase/functions/` — 10 Deno edge functions (the .edu gate, help fan-out, beers minting, GPS-gated stories…)

## Verify
```bash
npx tsc --noEmit   # clean
npx eslint src     # clean
```
Two physical iPhones required for real testing — the map is multiplayer.

