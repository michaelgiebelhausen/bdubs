# BDubsBoatClub — Product Specification v1.0

> **Working title.** "BDubs" / "BDubsBoatClub" is a working title only. "B-Dubs" is an active Buffalo Wild Wings trademark; the founder will workshop the final name and run a DIY trademark check before public launch. Nothing in this spec depends on the name.

**Status:** Spec locked 2026-07-05 after full design interview. Build ASAP via one-shot AI build strategy; invite-only play-testing before the end of summer 2026.

---

## 1. One-liner

A members-only map for college boaters: find the party, get there, get back, and never be stranded alone — because the club always sends somebody.

## 2. North Star — The Four Verbs

Every MVP feature must serve one of these or it's cut:

1. **Find the party** — live map, pins, Spot Stories
2. **Get there** — point-me-there navigation, ride/crew matching
3. **Get back** — Dock Me, sober captains, trip tracking
4. **Help out** — rescue flow, coolers, thumbs rep ("be a good community citizen")

**Product posture:** minimal features. The app is a thin door to a real-world scene, not a place to hang out. The draw is what it gives people *access to*, not the app itself.

## 3. Positioning & Strategy

- **Lead product:** the Party Map (daily habit, density engine). **Emotional promise:** the safety net ("you're never out there alone"). The map builds the user density that makes the safety promise real.
- **Vibe:** redneck yacht club for a hip college audience. Styling cues: BOTE "Hangout Suite" aesthetic; clean Savvy-Navvy-style blue-water map.
- **Community unit = the body of water. Trust unit = the school.** Users sign up school-by-school but interact lake-by-lake (a Clemson kid and a UGA kid on Hartwell see each other).
- **Launch:** single lake, single school — **Lake Hartwell / Clemson**. Saturate one lake before spending any attention elsewhere. Expansion playbook: copy-paste to the next lake+school pair (Lake Murray/USC, etc.).
- **Founding story:** named after Clemson students **Ben (B) and Will (Dubs)** — the public founders and faces. Ben & Will get famous; the silent partner stays fully invisible (see §13).

## 4. Membership & Identity

- **Hard .edu gate:** a valid .edu email is required to sign up. No exceptions in year one. Any accredited school's .edu works (not Clemson-only). Exclusivity IS the product early on.
- **Verify once, member forever** — plus a visible **class year** on every profile ("Clemson '27") so the community always sees who's who. If aging/old-heads ever becomes a vibe problem, the class-year data enables an alumni tier later. Recent alumni are welcome and are an expected density source.
- **18+ only** (ToS), effectively enforced by the .edu gate. No under-18 accounts, period.
- **Profile:** name, **photo gallery (multiple photos, including boat photos — not just one headshot)**, school, class year, optional boat details, coolers, rep score, squads in common (shown contextually).

## 5. The Map & Sessions

### 5.1 Set Sail / Dock session model
- Users appear on the map **only during an active session** they deliberately started ("Set Sail"). Ending it ("Dock") removes the pin. BDubs is a *"who's out right now"* beacon, never a passive tracker.
- **Auto-dock** safety net: stationary on land / app closed for X minutes → session ends automatically. Manual Dock button always available.
- A pin means "this person is on the water right now" — the map never lies.

### 5.2 Pins & clusters
- Members render as **black circle pins** on blue water. Multiple members at one location cluster into a single pin showing the **count**.
- Pins/clusters with fresh Spot Story posts (last ~3 hours) turn **green**; intensity/🔥 may scale with post volume.
- **Business pins** (see §11) are visually distinct — clearly "a place/service, not a person."
- **Hazard pins:** community-marked hazards (shallow spot, debris, sandbar). Explicitly informal/crowdsourced — never presented as authoritative chart data.

### 5.3 The two switches (status system)
Two independent settings, not one flat list:

**Switch 1 — Visibility (who can see me):**
| Mode | Effect |
|---|---|
| Stealth | Not on the map at all |
| Squads-only | Visible to the union of all my squads |
| All-in | Visible to everyone live on this lake |

**Switch 2 — Intent flag (what I'm signaling, shown on my pin):**
| Flag | Meaning |
|---|---|
| *(none)* | Just out |
| Looking for crew | I have open seats — come aboard |
| Looking for a ride | I'm on shore and want on a boat |
| Sober captain 🫡 | I'm sober and will drive a boat if someone needs me — mine or yours |

Combinations are legal (e.g., Squads-only + Looking for crew = only my people see my open seats).

**Sober captain is a person, not a boat** — a floating relief driver. A too-cooked crew doesn't abandon their boat; a sober captain comes aboard and pilots *their* boat back.

## 6. Navigation: Point-Me-There

- **MVP is a directional pointer, NOT a chartplotter.** Standard map tiles (satellite/marine-styled Mapbox). Tap any pin → straight-line **bearing, distance, ETA** ("Cove Party — 1.2 mi, NE, ~6 min") with an on-screen arrow that updates as you move.
- **Never implies safe routing.** In-app disclaimer, verbatim spirit: *"BDubs points you toward the party. It does not know what's under the water. Keep your eyes up."*
- **Phase 2 — depth layer:** license bathymetry per-lake (Hartwell first) and render it as an added Mapbox tile layer. Per-lake licensing turns Savvy Navvy's impossible full-coverage cost into a line item. This is why Mapbox was chosen — depth is an added layer later, not an engine swap.

## 7. The Safety Net — Need Help Flow

1. **Big "Need Help" button** → short pick-list: **Tow · Out of Gas · Mechanical · Pick up my crew · Need a sober driver · Other**.
2. **Tiered ping:** squads first; if unclaimed after a few minutes, widens to everyone live on the lake.
3. **Stealth override:** requesting help broadcasts your exact location regardless of visibility setting. Explicit and central to trust messaging: "Stealth keeps you hidden — unless you call for help."
4. **Claim model (like rideshare accept):** one helper taps "I've got you" → request locks to them → both parties watch each other's pins converge, with helper name/photo/rep and ETA. "Still need help?" escape hatch if the claimer flakes; everyone else sees "handled."
5. **Close-out — one tap, one meaning:** helper taps Done → helped kid sees *"Did [Name] get you sorted? 👍"* → that single thumbs-up simultaneously drops the beers into the helper's cooler (with a satisfying clink) **and** records the rep vouch. No paperwork, no GPS audits, no anti-fraud machinery at MVP — add friction only if the leaderboard ever gets visibly silly.
6. **Requester pays nothing, ever.** Beers are minted, not transferred. Asking for help must never feel like debt.
7. **No bounties. Ever.** Flat rewards; the club helps because that's the club.
8. **Hard line on real danger:** a permanent, separate **"Emergency? Call 911 / Coast Guard"** affordance, distinct from the friendly Need Help flow. BDubs never positions itself as an emergency service.

## 8. Get Back — Dock Me & Trip Safety

### 8.1 Dock Me
- Any rider, any time: **"I need a ride back to the dock."** Framed as the most normal button in the app — tired, sunburned, work shift, whatever. Pings nearby members/sober captains as a routine shuttle request (Shuttle Cooler beers for the helper).
- **The safety feature is hidden inside a convenience feature.** Deliberately NOT branded as a distress signal (no "angel shot" language) — the innocence is the disguise; using it never signals anything to anyone, including the captain.
- Under the hood (never announced):
  1. Every Dock Me is **timestamped in the trip log** (boat, captain, location, time) as ordinary trip data.
  2. **Pattern detection:** a captain accumulating early-exit requests from many different riders across trips gets flagged for review — no individual ever had to accuse anyone.
  3. **Trip-watcher ping, default ON:** "let [roommate] know I'm heading back" — reads as convenience, works as safety.
  4. True emergencies route to the always-present 911 affordance (§7.8) — Dock Me never has an "escalate" button, keeping its innocence intact.

### 8.2 Trip tracking
- When a rider boards via a match, the app logs "aboard [captain]'s boat" and offers **share-my-trip**: a chosen friend watches her pin until she's back at the dock. On by default for matched rides. If anything ever goes wrong, there's a record.

## 9. Ride / Crew Matching

The highest-upside, highest-risk feature. Designed defensively:

- **Rider initiates, always.** Captains can list open seats ("Looking for crew") but **cannot browse or cold-contact riders**. People flagged "Looking for a ride" appear only as a **count at a dock/ramp location** ("3 at Twelve Mile ramp"), never as browsable profiles.
- **Dating-app-style review before request:** rider taps a boat → sees captain's full profile — photos (boat included), school, class year, rep score, coolers, **mutual squadmates** ("2 of your squadmates have sailed with him") — then decides to request. The person with less physical power keeps the initiative.
- **Group requests:** "me +2 friends." Solo riders get a gentle "bring a friend?" nudge.
- **Chat exists only inside an active match/request** (like Uber driver chat). No general DMs at MVP. No squad chat either — they have iMessage/GroupMe; don't build a worse group chat.

## 10. Beers, Coolers & Rep

### 10.1 Two separate signals
- **Beers (coolers)** = contribution volume. Gamified, fun, grindable. *"When you help somebody move, they buy you a case of beer — the currency of friendship."*
- **Thumbs rep** = trust. Earned only from a human tap by the person you helped. This is the number a rider checks before boarding a stranger's boat. Never merged with beers — grinding can't fake trustworthiness.

### 10.2 The Coolers
Profile shows a set of coolers, one per help category, each filling with beers earned doing that kind of help. Coolers **look like coolers** (iconography), with natural tiers (six-pack / case / keg):

| Cooler | Earned by | Beers |
|---|---|---|
| 🛥️ Tow Cooler | Delivering a tow | 24 (a case) |
| 🔧 Wrench Cooler | Mechanical assist / helping fix a boat | 48 (two cases) |
| ⛽ Gas Cooler | Fuel runs | 24 |
| 👯 Shuttle Cooler | Crew pickups / Dock Me rides | 12 |
| 🚫🍺 DD Cooler | **Completed** sober-captain drives (claimed → delivered → 👍). Flying the flag earns nothing; the drive does. | 24 |
| ⚠️ Scout Cooler | Marking a hazard | **6** |
| 📸 (Scout) | Posting a Spot Story pic | **1** (cap ~1/spot/day) |

*(Per-action amounts other than user-specified hazard=6, party pic=1, tow=24, mechanical=48 are defaults — tune in beta.)*

- A full Wrench Cooler ≈ "verified helper by type": a stranded kid sees this guy has fixed boats before.
- **Status only at MVP.** Beers buy nothing real. No redemption, no cash value, and **never redeemable for actual alcohol** — "beers" is a wink, a unit of gratitude, not a supply chain. Real-world perks (sponsor discounts, merch) are a distant, lawyered maybe.
- **One leaderboard:** per-lake "Top Helpers" (total beers). No squad leaderboards, no rivalry mechanics — cut for minimalism.

## 11. Spot Stories & Business Pins

### 11.1 Spot Stories (the green-pin system)
External social APIs (IG/TikTok/Snap) are closed — location-based content cannot be pulled. Native content is also strategically better: it's the moat and the daily-open habit.

- **Posting:** while live on the water, snap a photo in-app; it attaches to your current location/cluster and joins that spot's shared story reel. **GPS-gated — you can only post to a spot you're physically at.** A green pin is proof of life, never marketing.
- **Composer copy, verbatim:** *"Earn a beer for posting the scene. Don't get anybody in trouble."* — norm-setting in nine words instead of a content policy.
- **Ephemeral: 24 hours, gone.** Matches the vibe, forces daily opens, shrinks moderation.
- **Green pin:** fresh posts (last ~3h) turn the pin green; tap → story reel, newest first.
- **Audience:** everyone on that lake. Composer warns stealth users: posting reveals you were at this spot.
- **Share-out loop:** every pic exports to IG/Snap/TikTok with BDubs watermark + spot name — the growth engine (push to their platforms since we can't pull).
- **Moderation floor (minimal by design):** report button → N reports auto-hides → founder review queue. Moderate genuine dangers, not vibes — don't police red cups. AI pre-screening is a fast-follow. **Photos only at v1.0**; short video is the first fast-follow (storage + moderation cost).

### 11.2 Business pins & ads (manual, day one)
- **Business pins at MVP:** marinas, gas docks, lake restaurants, and **Ben & Will's boat detailing business** (founding advertiser — perfectly native: people looking at a boat map are the audience for boat detailing). Tap → simple card: name, photo, blurb, offer, call/link.
- Gas docks earn their map slot by being genuinely useful in the out-of-gas flow.
- Optional second surface: an occasional sponsored card in a Spot Story reel (max 1 per N stories). **No banners** — banners make apps feel cheap.
- **Fully manual:** advertisers added as Supabase rows. No self-serve portal, no targeting, no ad platform. A spreadsheet business.

## 12. Squads

- A **mutual, named friend-group** — like a group chat, not a follower graph ("Sig Ep Lake Crew"). Formed from people you know personally, via invite link / QR at the dock.
- Multiple squads per user; "Squads-only" visibility = union of all your squads.
- **Soft cap: 25** — people who'd actually come get you, not a follower list.
- Squads do exactly two things: **gate visibility** and **get first dibs on help pings**. No squad chat, no squad leaderboards, nothing else.

## 13. Entity, Liability & Brand Posture

- **Separate LLC** owns the app (spun out from BOH Ventures so a lawsuit can't reach other projects). General liability insurance quote before real users.
- **Founder visibility:** Ben & Will are the public founders and faces of the brand. The originating founder is **fully invisible — zero public association**, quiet LLC membership only.
- **ToS with serious teeth, written for humans,** one screen at signup: *BDubs is a bulletin board, not a rescue service — members help members, at everyone's own risk. We don't verify anyone's seamanship. Boat sober, wear the vest, call 911 for real emergencies.* Plus the sober-captain clause: a sober captain piloting your boat is legally the same as handing your keys to a friend — peer-to-peer, at your own risk. Lawyer-reviewed before launch (~$1–2k).
- **Strong anti-BUI language** throughout the app: drunk captaining is hit hard and explicitly.
- **Beer branding posture:** the name winks, the app never pours. Beers = universal currency of gratitude ("I owe you a beer" is idiom, not incitement). No drinking imagery in official UI; coolers are the icons. App-store description leads with safety (never stranded / sober captains / get home), not party discovery.
- **Name:** working title pending workshop + DIY trademark check (Buffalo Wild Wings owns "B-Dubs"; note BWBoatClub.com already exists as a boat rental).

## 14. Tech Stack

| Layer | Choice | Why |
|---|---|---|
| Platform | **iOS first** | ~85%+ iPhone share among SE college students; Android when a lake demands it |
| Framework | **React Native + Expo** | AI-buildable, one codebase → Android nearly free later, Expo handles builds/push/OTA |
| Map | **Mapbox** | Custom blue-water styling; supports added tile layers → licensed bathymetry later without an engine swap; 50k free loads/mo |
| Backend | **Supabase** | Postgres + PostGIS (geo-queries), realtime channels (live pins), auth w/ email verification (.edu gate), storage (Spot Stories); founder's standard stack |

Usage context to design for: blinding sun, wet hands, one bar of signal, 40% battery in a dry bag. Big targets, high contrast, graceful offline degradation.

## 15. MVP Scope (v1.0 — locked)

**IN:**
1. .edu-gated signup; profile with **multi-photo gallery incl. boat photos**, school, class year, optional boat details
2. Set Sail / Dock sessions → live map, black pins, cluster counts, auto-dock
3. Two switches: visibility (Stealth/Squads/All-in) + intent flag (none/Crew/Ride/Sober captain)
4. Squads: create, invite link, cap 25
5. Point-me-there: bearing, distance, ETA to any pin
6. Need Help: pick-list → tiered ping → claim → converging pins → one-tap 👍 (beers + rep); permanent 911/Coast Guard affordance
7. Dock Me + trip logging + trip-watcher share (default on) + silent pattern detection
8. Ride/crew matching: rider-initiates, captain profile review, group requests, match-scoped chat
9. Coolers & beers on profiles + per-lake Top Helpers list
10. Spot Stories: photos only, 24h expiry, GPS-gated, 1 beer, watermark share-out, report→auto-hide
11. Hazard pins (**6 beers**)
12. Business pins + small manual ad space
13. Report / block

**OUT until earned:** Android, depth charts (Phase 2, Hartwell first), video stories, sponsored story cards, alumni tier, AI moderation, any chat beyond matches, squad features beyond visibility/pings, bounties (forever).

## 16. Build & Launch Plan

- **Build: ASAP, one-shot API strategy** using the latest AI building models. Go for it, start playing with it **before summer 2026 ends**.
- **Distribution: invite-only** among Ben & Will's actual crews on Hartwell — real squads, real boats, this season. Learn on live water, iterate through fall/winter, full Clemson push at the start of the spring 2027 lake season.
- **Density before everything:** no second lake, no marketing spend beyond Hartwell until the map is undeniably alive.

## 17. Success Metrics

- **The scoreboard: 15+ simultaneous Set-Sail sessions on Lake Hartwell on a nice Saturday afternoon** (college-students-with-boats is a small pool; count rises as recent alumni join).
- **The north-star moment: the first organic stranger rescue** — helper and helped with no mutual squads. That's the day the safety promise became real.

---

## Appendix A — Decisions Log (from design interview, 2026-07-05)

| # | Decision |
|---|---|
| 1 | Party Map leads; safety net is the emotional promise |
| 2 | Launch Hartwell/Clemson only; lake = community, school = trust layer |
| 3 | Hard .edu gate, any school; no non-students in year one |
| 4 | Set Sail/Dock session beacon; manual + auto dock; never passive tracking |
| 5 | Point-me-there MVP; per-lake licensed depth = Phase 2 |
| 6 | Help pick-list; tiered ping; stealth override; claim model; 911 hard line |
| 7 | Beers = status only; coolers per help type; rep separate from beers |
| 8 | Rider-initiates matching; social proof; trip tracking; match-only chat |
| 9 | "Dock Me" neutral framing (no angel-shot branding); silent trip log, pattern detection, trip-watcher default on |
| 10 | Native ephemeral Spot Stories; GPS-gated; minimal moderation; "don't get anybody in trouble" |
| 11 | One-tap close-out; no anti-cheat machinery at MVP; no bounties ever |
| 12 | Squads = group-chat-shaped, cap 25, visibility + ping priority only |
| 13 | Two-switch status model; sober captain = a person willing to drive any boat |
| 14 | iOS / React Native + Expo / Mapbox / Supabase |
| 15 | Free at MVP with manual business pins/ads from day one (B&W detailing = founding advertiser) |
| 16 | Separate LLC; founder invisible, Ben & Will the faces; ToS with teeth; beers-as-gratitude posture; 18+ |
| 17 | Name = working title (BWW trademark risk); verify-once + visible class year |
| 18 | MVP scope locked; build ASAP, invite-only this summer; success = 15 Saturday pins |
