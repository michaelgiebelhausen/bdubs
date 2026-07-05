// BDubs design tokens — 1:1 mirror of docs/design.md YAML front matter.
// "Sun-Bleached Nautical Utility": light-only, high-contrast, decal energy.

export const color = {
  // canvas
  water: "#BDE0EE",
  land: "#EDE6D6",
  bone: "#F7F4EC",
  sand: "#E7D8B9",
  // ink
  ink: "#0E2A3A",
  inkSoft: "#4A6473",
  inkFaint: "#8AA0AC",
  // brand — each color has ONE job (see design.md § Colors)
  teal: "#00A9A5",
  tealDeep: "#007A80",
  orange: "#FF5A2D", // rescue only
  sceneGreen: "#37B36B",
  hull: "#14181C",
  buoyYellow: "#F5B301",
  // functional
  danger: "#D7263D",
  disabled: "#C9D4D9",
  overlay: "rgba(14,42,58,0.55)",
  line: "#D8DDD2",
} as const;

export const font = {
  display: "BarlowCondensed_700Bold",
  displayItalic: "BarlowCondensed_700Bold_Italic",
  body: "Barlow_400Regular",
  bodyMedium: "Barlow_500Medium",
  bodySemi: "Barlow_600SemiBold",
  mono: "IBMPlexMono_500Medium",
} as const;

export const text = {
  hero: { fontFamily: font.displayItalic, fontSize: 40, letterSpacing: 0.5, textTransform: "uppercase" as const, color: color.ink },
  title: { fontFamily: font.display, fontSize: 28, textTransform: "uppercase" as const, color: color.ink },
  heading: { fontFamily: font.bodySemi, fontSize: 20, color: color.ink },
  body: { fontFamily: font.body, fontSize: 17, color: color.ink },
  label: { fontFamily: font.bodyMedium, fontSize: 15, color: color.ink },
  caption: { fontFamily: font.body, fontSize: 13, color: color.inkSoft },
  data: { fontFamily: font.mono, fontSize: 16, color: color.ink },
} as const;

export const space = { xs: 4, s: 8, m: 12, l: 16, xl: 24, xxl: 32, xxxl: 48, huge: 64 } as const;

export const radius = { pin: 999, button: 14, card: 18, sheet: 24, chip: 999 } as const;

export const touch = { minTarget: 52, fab: 64, primaryButtonHeight: 56 } as const;

export const shadow = {
  card: { shadowColor: color.ink, shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.1, shadowRadius: 8, elevation: 3 },
  sheet: { shadowColor: color.ink, shadowOffset: { width: 0, height: -4 }, shadowOpacity: 0.18, shadowRadius: 24, elevation: 12 },
  fab: { shadowColor: color.ink, shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.25, shadowRadius: 12, elevation: 8 },
} as const;

export const motion = {
  fast: 150,
  base: 250,
  slow: 450, // celebrations only: beers clink + arrival
  spring: { damping: 18, stiffness: 220 },
} as const;

export const theme = { color, font, text, space, radius, touch, shadow, motion } as const;
export type Theme = typeof theme;
