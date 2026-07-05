---
# BDubsBoatClub design tokens — machine-readable source of truth.
# Consumed by src/theme.ts (TASK-011 reconciliation). Hex values are final unless design review says otherwise.

meta:
  name: "BDubs — Sun-Bleached Nautical Utility"
  version: 1
  mode: light-only            # sunlight readability IS the use case; no dark mode at MVP
  references:
    vibe: "https://www.boteboard.com/collections/hangout-suite"        # BOTE Hangout Suite — coastal color pop, outdoor-lifestyle confidence
    map: "https://ww3.savvy-navvy.com/"                                # Savvy Navvy — pale blue-water chart calm, clean white cards

color:
  # --- canvas ---
  water:        "#BDE0EE"     # map water — Savvy-Navvy pale chart blue (Mapbox style, not UI surface)
  land:         "#EDE6D6"     # map land — sun-bleached shore
  bone:         "#F7F4EC"     # app surface — off-white "boat deck," never pure white (glare-friendly)
  sand:         "#E7D8B9"     # secondary surface — sandbar tan (cards, sheets accents)

  # --- ink ---
  ink:          "#0E2A3A"     # primary text — deep harbor navy (not black; reads warm in sun)
  ink-soft:     "#4A6473"     # secondary text
  ink-faint:    "#8AA0AC"     # placeholders, timestamps

  # --- brand ---
  teal:         "#00A9A5"     # PRIMARY — BOTE-style aqua teal: Set Sail, primary buttons, active states
  teal-deep:    "#007A80"     # pressed/active teal
  orange:       "#FF5A2D"     # RESCUE — safety orange: Need Help, urgent pins, 911-adjacent surfaces ONLY
  scene-green:  "#37B36B"     # green pins / fresh Spot Stories / success
  hull:         "#14181C"     # member pins — hull black
  buoy-yellow:  "#F5B301"     # hazard pins ⚠ + beer/cooler accents

  # --- functional ---
  danger:       "#D7263D"     # destructive actions, report/block confirms
  disabled:     "#C9D4D9"
  overlay:      "rgba(14,42,58,0.55)"   # sheet scrims — navy, never gray
  line:         "#D8DDD2"     # hairline borders

type:
  display: "Barlow Condensed"       # 700 + 700-italic — outboard-decal / boat-transom lettering energy
  body:    "Barlow"                 # 400/500/600 — utilitarian Americana, superb glare legibility
  mono:    "IBM Plex Mono"          # 500 — coordinates, bearings, distances, ETAs
  scale:
    hero:    { font: display, size: 40, weight: 700, style: italic, tracking: 0.5, case: upper }   # "SET SAIL"
    title:   { font: display, size: 28, weight: 700, case: upper }
    heading: { font: body, size: 20, weight: 600 }
    body:    { font: body, size: 17, weight: 400 }
    label:   { font: body, size: 15, weight: 500 }
    caption: { font: body, size: 13, weight: 400 }
    data:    { font: mono, size: 16, weight: 500 }        # "1.2 MI · NE · 6 MIN"

space:
  unit: 4
  scale: [4, 8, 12, 16, 24, 32, 48, 64]
  screen-margin: 16
  sheet-padding: 24

radius:
  pin: 999          # circles
  button: 14
  card: 18
  sheet: 24         # top corners of bottom sheets
  chip: 999

touch:
  min-target: 52    # pt — ABOVE the 48pt floor; wet thumbs on a bouncing boat
  fab: 64
  primary-button-height: 56

elevation:
  card:  "0 2 8 rgba(14,42,58,0.10)"
  sheet: "0 -4 24 rgba(14,42,58,0.18)"
  fab:   "0 4 12 rgba(14,42,58,0.25)"

motion:
  fast: 150         # ms — presses, toggles
  base: 250         # sheets, transitions
  slow: 450         # celebrations only
  spring: { damping: 18, stiffness: 220 }   # reanimated default
---

# BDubs Design System — "Sun-Bleached Nautical Utility"

**The one-sentence brief:** Savvy Navvy's calm pale-water chart is the stage; BOTE's punchy coastal confidence is the actor — and everything must read through polarized sunglasses on a bouncing boat at 2pm.

**The vibe in five words:** boat decal, not yacht brochure.

This is a light-only, high-contrast system. The redneck-yacht-club personality lives in the *typography* (condensed italic decal lettering), the *color pops* (teal, safety orange, buoy yellow against bone), and the *copy* — never in clutter. The map is the hero on every screen that has one; UI floats above it as bone-white cards and sheets with navy ink.

## § Colors

**The 60/30/10 rule here:** ~60% bone/water canvas, ~30% harbor-navy ink, ~10% brand pop — and the pops are *jobs*, not decoration:

| Color | Job — and ONLY this job |
|---|---|
| `teal #00A9A5` | The club's hand: Set Sail, primary CTAs, active switches, selected states, links |
| `orange #FF5A2D` | Rescue only: Need Help FAB, open help-request pins, urgent banners. **Never decorative.** If orange appears, someone needs something. |
| `scene-green #37B36B` | The party signal: green pins, fresh-story rings, success confirms |
| `buoy-yellow #F5B301` | Hazards ⚠ and the beer economy (cooler fills, beer counts, tier badges) |
| `hull #14181C` | Member pins on water, and nothing else |
| `danger #D7263D` | Destructive/moderation confirms only |

Rules:
- **No gradients anywhere** except one: the Set Sail hero button may carry a subtle `teal → teal-deep` vertical gradient. Everything else is flat — decals are flat.
- **Never pure white, never pure black.** Bone (`#F7F4EC`) and hull (`#14181C`) keep the sun-bleached warmth.
- Contrast: all text on bone/sand must hit WCAG AA at minimum; `ink` on `bone` is ~12:1. Orange and teal are surface/fill colors with white or ink text — never text colors on bone below 20pt.

## § Typography

- **Display — Barlow Condensed Bold (+Italic), UPPERCASE:** the boat-transom / outboard-motor-decal voice. Screen titles, the Set Sail button, cooler tier badges ("CASE"), section headers. The italic variant is the flex voice — leaderboard ranks, "SOMEBODY'S COMING."
- **Body — Barlow 400/500/600:** everything readable. Generous 17pt default (sun + spray + motion = bump everything one size from habit).
- **Mono — IBM Plex Mono 500:** all *instrument data* — distances, bearings, ETAs, coordinates, counts. `1.2 MI · NE · ~6 MIN` set in mono reads like a depth-finder, which is exactly the trust register the nav overlay needs.

Load via `@expo-google-fonts/barlow`, `@expo-google-fonts/barlow-condensed`, `@expo-google-fonts/ibm-plex-mono`. Dynamic Type: respect user scaling on body/label/caption; display sizes may cap at 1.3×.

## § Layout

- **Map-first composition:** the map owns the full viewport; chrome floats. Top: status strip (safe-area inset, bone at 92% opacity, hairline `line` bottom border). Bottom-right: FAB stack. Bottom-left: 911 pill. Nothing else touches the map screen.
- **Bottom sheets, always** (radius 24 top corners, sheet elevation, drag handle): member peek, spot reel entry, help flow, request sheets. One-handed reach is law — no top-anchored modals, no centered dialogs except destructive confirms.
- **52pt minimum targets, 64pt FABs, 56pt primary buttons.** Spacing on the 4pt scale; screen margin 16; sheets pad 24.
- **Asymmetry note:** sheets and cards sit flush to screen edges with the map breathing above — the intentional "chart table" composition. Resist the urge to center things.

## § Components

- **`pin-member`** — 18pt hull-black circle, 2.5pt bone ring (lifts it off the water color). Intent flag renders as a 12pt badge kissing the top-right: 🫡 sober (teal circle), seats count (teal), ride (sand). Stale session: 40% opacity before auto-dock removal.
- **`pin-cluster`** — 34pt hull circle, bone ring, count in Barlow Condensed Bold 16pt bone. Fresh stories: ring becomes `scene-green` at 3.5pt with a slow 2s pulse (the only ambient animation on the map).
- **`pin-help`** — orange 26pt circle with bone life-ring glyph; 1s pulse. Claimed: pulse stops, ring gains a teal check.
- **`pin-hazard`** — buoy-yellow rounded-triangle ⚠, ink glyph. Detail sheet carries "community-marked, not a chart."
- **`pin-business`** — 22pt **square** (radius 6), sand fill, ink glyph by category (⛽ 🍽 🔧). Squares = places, circles = people; the shape IS the taxonomy.
- **`fab-setsail`** — 64pt teal circle (the one allowed gradient), bone anchor glyph. Live state morphs to a bone "DOCK" chip with teal border.
- **`fab-help`** — 64pt orange, bone life-ring glyph. Always visible when live. Never shrinks, never hides behind sheets.
- **`pill-911`** — bottom-left, bone bg, danger border + text: "Real emergency? 911". Compact (caption size) but permanent.
- **`status-strip`** — visibility segmented control (Stealth/Squads/All-in) + intent chip + friends-only toggle. Segments 36pt tall, teal active fill, ink labels.
- **`sheet-member`** — photo left (56pt, radius 14), name + "Clemson '27" (caption, ink-soft), rep ★ count, mini cooler row, two buttons: "POINT ME THERE" (primary) / "View profile" (ghost).
- **`nav-card`** — bone card: destination in display type, data line in mono (`1.2 MI · NE · ~6 MIN`), 96pt teal bearing arrow above, disclaimer in caption/ink-faint pinned to card bottom (verbatim, never truncated).
- **`cooler-shelf`** — the flex centerpiece: 6 cooler illustrations (flat decal style, 2-color: ink outline + state fill). Fill rises with beer count like a thermometer. Tier badge (SIX-PACK / CASE / KEG) in condensed italic on a buoy-yellow chip. Tapping a cooler shows its count in mono + how it's earned.
- **`type-grid` (Need Help)** — 2-column grid of 96pt-tall cards: glyph + label in display type. Orange selected state. Three taps or fewer, gloves-on target sizes.
- **`chat-thread`** — minimal: sand bubbles (them) / teal bubbles (mine), mono timestamps, no avatars inside the thread (the context is two people).
- **`rank-row`** — leaderboard: rank in condensed italic 24pt, avatar, name + class year, beer total in mono + buoy-yellow beer glyph, top-cooler icon. Own row: teal 2pt border.
- **`button-primary`** — 56pt, radius 14, teal fill, bone label in Barlow 600 17pt. Pressed: teal-deep, scale 0.98.
- **`button-ghost`** — transparent, ink label, hairline border.
- **`toast`** — bone chip, ink text, bottom-anchored above the FABs; success variant gains a scene-green left bar; club-voice copy only.

## § Motion

Restraint everywhere, celebration exactly twice:

1. **The beers clink (confirm-help, helper side):** beer count rolls up in mono, cooler fill rises with a spring, ONE bottle-cap particle pop in buoy-yellow, 450ms. This is the product's dopamine moment — it earns the budget.
2. **Arrival (point-me-there <100m):** bearing arrow springs to vertical, card flips to "YOU MADE IT. GO BE SOMEBODY." 450ms.

Everything else: 150ms opacity/scale on presses; 250ms sheet slides (spring damping 18 / stiffness 220); the cluster green pulse (2s, subtle); the help-pin pulse (1s). **No skeleton shimmer** — static bone placeholders (shimmer reads as a glare artifact in sun). No parallax, no scroll effects, no confetti.

## § Map Style (Mapbox Studio)

Build a custom style named `bdubs-chart`:
- Water `#BDE0EE` flat (no depth shading at MVP — that's the Phase 2 bathymetry layer's job), land `#EDE6D6`, shoreline hairline `#9FC4D4`.
- Kill road/POI noise beyond major roads faint at low zoom; boat ramps + marina labels stay (ink-soft, Barlow).
- No terrain hillshade — chart-flat like Savvy Navvy, not satellite drama.
- Labels minimal: lake name, cove names where OSM has them (these become spot names).

## § Do's and Don'ts

**DO**
- Let the map breathe — when in doubt, remove chrome.
- Use mono for every number a boater acts on (distance/bearing/ETA/counts).
- Keep decal energy: flat fills, chunky condensed caps, 2-color illustrations.
- Test every screen outdoors at noon before calling it done.
- Keep orange sacred — its scarcity is what makes the Need Help button findable in panic.

**DON'T**
- ❌ Purple, gradients-as-decoration, glassmorphism, dark mode.
- ❌ Drinking imagery — bottles, glasses, foam. Coolers are coolers (closed, iconic). Beer counts are numbers with a wink, per brand posture in product-vision.md §4.
- ❌ Pure white/black, thin fonts (<400), text below 13pt, gray-on-gray.
- ❌ Centered modals, top-anchored actions, hover-dependent anything.
- ❌ Yacht-club clichés (rope borders, captain's hats, serif crests) AND AI-slop defaults (Inter, purple-on-white, glossy cards). The brand is a Clemson kid's boat, not a marina gift shop.
- ❌ Animation on the rescue path beyond the two sanctioned celebrations — panic UX must be still.

## § Reconciliation Notes for the Build

- `src/theme.ts` (TASK-011) mirrors the YAML front matter 1:1 — token names become the TS object keys.
- Fonts land in Phase 0 via `@expo-google-fonts/*` + `expo-font` preload in the root layout.
- The BDubs watermark + app icon derive from the decal language: condensed italic wordmark on a teal chip — **swappable assets** (`assets/watermark.png`, `assets/icon.png`) pending the trademark decision (PRD Open Q1).
- Reference imagery for any future human designer: BOTE Hangout Suite (color confidence, lifestyle warmth) and Savvy Navvy (chart calm, card cleanliness). Screenshots can be dropped in `docs/design-refs/` by the founders when convenient — the tokens above already encode the takeaways.
