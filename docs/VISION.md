# Vision — BDubsBoatClub

> Captured by the Product Planner skill. This file is the source of truth for
> generating product-vision.md, prd.md, and product-roadmap.md. Edit it directly
> and re-run the Product Planner to regenerate downstream documents.
>
> Note: intake was pre-filled from `docs/product-spec.md` (locked 2026-07-05 after
> a full grill-me design interview). The product spec remains the detailed
> feature-level source of truth; this file summarizes it for document generation.

**Created:** 2026-07-05
**Updated:** 2026-07-05

## Founder

- **Name:** Ben & Will ("B" and "Dubs") — co-founders
- **Expertise:** Clemson College students; lifelong lake boaters on Lake Hartwell; operators of a boat detailing business serving the lake community
- **Background:** Ben and Will are the guys everyone on Hartwell already calls when a boat won't start. They've lived the target user's life — cheap boats, sandbar parties, engine trouble at the worst moment — and they run a detailing business that keeps them plugged into every dock on the lake. The app is the club they already informally run, made real. (A silent partner backs the venture and stays fully out of the public story.)

## Purpose

- **Who you help:** College students (and recent grads) near bodies of water who've scraped together enough money for a cheap boat — or who want on one — to get out on the lake and party at the sandbar/cove
- **Problem you solve:** Cheap boats break. When your engine dies or the gas runs out mid-lake, you're stranded with a boatload of people and no one to call except an expensive tow service. And on the social side: you can never tell where the party actually is until you've already burned gas looking.
- **Desired transformation:** From "out there alone in a sketchy boat, hoping nothing goes wrong" → "member of a club where the map shows you the party, and if something breaks, somebody's already on the way. It's not the end of the world — you're never stranded by yourself."
- **Why you:** Ben & Will ARE the persona — Clemson boaters with lake-wide social reach and a detailing business that makes them trusted, known faces at every dock. They can seed the first squads personally.

## Product

- **Name:** BDubsBoatClub (working title — trademark check pending; "B-Dubs" is a Buffalo Wild Wings mark)
- **One-liner:** A members-only live map for college boaters: find the party, get there, get back, and never be stranded alone — the club always sends somebody.
- **How it works:** You verify with your .edu email and join your lake. When you head out you tap "Set Sail" and appear as a pin on the live map; clusters show where the crowd is, and pins turn green when people post Spot Story photos from the scene. Tap a pin and the app points you there (bearing, distance, ETA). If your boat breaks, hit Need Help — squads get pinged first, then the whole lake — and one member claims the rescue while you watch their boat converge on yours. Helpers earn "beers" into themed coolers (Tow, Wrench, Gas...) plus a trust vouch from the person they helped.
- **Key capabilities:**
  - Live opt-in party map with Set Sail/Dock sessions, squads, and visibility/intent statuses
  - Member-to-member help requests (tow, gas, mechanical, crew pickup, sober driver) with tiered pings and a claim model
  - Beers-in-coolers status economy plus a separate one-tap trust/rep signal
  - Ephemeral GPS-gated Spot Stories that turn pins green ("what's happening at the hangout")
  - Rider-initiated boat-ride matching with trip tracking and the innocuous "Dock Me" ride-home button
- **Platform:** mobile
- **Market differentiation:** Nothing serves this person. Marine apps (Savvy Navvy, Navionics) are navigation tools for older boat owners — no social layer, no community, no rescue net. Snap Map shows friends but knows nothing about boats, lakes, or getting help. Commercial towing (Sea Tow, ~$120+/yr memberships) is what your dad buys. BDubs is .edu-gated, lake-organized, and turns the existing college social fabric into both the party layer and the safety net — exclusivity IS the product.
- **Magic moment:** You're dead in the water at 4pm with four friends aboard — you tap Need Help, and three minutes later you're watching a pin with a name, face, and a full Tow Cooler turn toward you across the map. Somebody's coming. (Party-side twin: opening the map Saturday at noon and seeing the sandbar cluster glowing green with 14 people already there.)

## Audience

- **Primary user:** "Tanner," 20, Clemson junior. Bought a $4,500 mid-90s bowrider with two roommates. On Hartwell every warm Saturday. Wants to find the sandbar party, fill his empty seats, and not think about what happens when the engine — which is definitely going to fail — fails.
- **Secondary users:**
  - Students without boats ("Looking for a ride") who want to get out on the water — likely heavily female, the demand side of ride matching
  - Recent alumni still on the lake — extra density and the most-equipped helpers
  - Lakeside businesses (marinas, gas docks, restaurants, Ben & Will's detailing) as manually-managed advertisers, not members
- **Current alternatives:** Group chats and guesswork for finding the party; flagging down random boats or calling commercial towing (Sea Tow/TowBoatUS) when stranded; Snap Map for "where are my friends" on land
- **Frustrations:** Group chats can't show the whole lake; commercial towing is expensive and aimed at older owners; Snap Map doesn't know what a boat, a lake, or a tow is; no product combines "where's the party" with "who'll rescue me"

## Business

- **Revenue model:** ad-supported
- **90-day goal:** App live in TestFlight before summer 2026 ends; invite-only beta across Ben & Will's real crews (~2–3 squads, 30–40 members) on Lake Hartwell; first real tows/rescues completed through the app; first business pin live (B&W Detailing as founding advertiser)
- **6-month vision:** Full Clemson push at the start of the spring 2027 lake season; the scoreboard metric — 15+ simultaneous Set-Sail sessions on Hartwell on a nice Saturday — achieved; the north-star moment logged: first organic stranger rescue (helper and helped with no mutual squads); 2–3 paying lakeside business pins offsetting costs
- **Constraints:** Non-technical founding team building via AI coding agents ("one-shot API strategy"); minimal budget (free tiers: Mapbox 50k loads, Supabase, Expo); ship before the 2026 boating season ends; liability-conscious posture throughout (separate LLC, lawyer-reviewed ToS, strong anti-BUI language, silent partner invisible)
- **Go-to-market:** Density before everything — one lake, one school. Invite-only through Ben & Will's crews this summer; watermarked Spot Story share-outs to Instagram/Snap/TikTok as the organic growth engine; full Clemson launch April 2027 when the lake season opens; no second lake until Hartwell's map is undeniably alive

## Brand Voice

- **Personality:** Redneck yacht club for a hip college audience — the funny, capable friend who shows up with a tow rope and a cooler. Irreverent but never reckless: the app winks about beers, and gets dead serious exactly twice (drunk captaining, real emergencies). Styling cues: BOTE "Hangout Suite" aesthetic on a clean Savvy-Navvy blue-water map.
- **Tone of voice:** Short, plain, funny where stakes are low; blunt where they're high. Beers are the currency of gratitude, never an invitation to drink. Examples — composer: "Earn a beer for posting the scene. Don't get anybody in trouble." Rescue close-out: "Did Tanner get you sorted? 👍" Disclaimer: "BDubs points you toward the party. It does not know what's under the water. Keep your eyes up." Safety line: "Stealth keeps you hidden — unless you call for help."

> Visual identity (mood, anti-patterns, design tokens) is deliberately not
> captured here — it lives in docs/design.md, generated by the Design System
> skill from image references.

## Tech Stack

- **App type:** mobile
- **Frontend:** React Native + Expo (iOS first) — AI-buildable, one codebase makes Android nearly free later, Expo handles builds/push/OTA; ~85%+ iPhone share among SE college students
- **Backend:** Supabase — Postgres + PostGIS for geo-queries, realtime channels for live pins, storage for Spot Stories; the founding team's standard stack
- **Database:** Supabase Postgres (with PostGIS) — included with backend; geo-queries like "everyone within 5 miles" are native
- **Auth:** Supabase Auth — email verification natively enforces the hard .edu gate (domain check on signup)
- **Payments:** None — app is free to members; ad revenue (business pins) is invoiced manually off-platform, no in-app payments at MVP
- **Analytics:** None — deliberately minimal at MVP; the success metric (simultaneous sessions) is a Supabase query, not an analytics product. Add PostHog later if needed
- **Email:** None — Supabase Auth handles .edu verification emails natively; no other email at MVP
- **Error tracking:** Sentry — crash reporting is non-negotiable for an app people use as a safety net on the water
- **Maps (additional):** Mapbox — custom blue-water styling, supports added tile layers so licensed per-lake bathymetry (Hartwell first) arrives later as a layer, not an engine swap; 50k free loads/month

## Tooling

- **Coding agent:** Claude Code
