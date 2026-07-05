// Point-me-there math (FR-006): haversine distance, initial bearing, ETA.
// Straight-line only — BDubs points, it does not route.

export type LatLng = { lat: number; lng: number };

const R_MI = 3958.8; // Earth radius, miles
const rad = (d: number) => (d * Math.PI) / 180;
const deg = (r: number) => (r * 180) / Math.PI;

export function distanceMiles(a: LatLng, b: LatLng): number {
  const dLat = rad(b.lat - a.lat);
  const dLng = rad(b.lng - a.lng);
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * R_MI * Math.asin(Math.sqrt(h));
}

/** Initial great-circle bearing from a to b, degrees clockwise from true north. */
export function bearingDegrees(a: LatLng, b: LatLng): number {
  const y = Math.sin(rad(b.lng - a.lng)) * Math.cos(rad(b.lat));
  const x =
    Math.cos(rad(a.lat)) * Math.sin(rad(b.lat)) -
    Math.sin(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.cos(rad(b.lng - a.lng));
  return (deg(Math.atan2(y, x)) + 360) % 360;
}

const POINTS = ["N", "NNE", "NE", "ENE", "E", "ESE", "SE", "SSE", "S", "SSW", "SW", "WSW", "W", "WNW", "NW", "NNW"] as const;

export function compassPoint(bearing: number): string {
  return POINTS[Math.round(((bearing % 360) / 22.5)) % 16];
}

export const DEFAULT_BOAT_MPH = 20; // PRD FR-006; tune via config if needed

export function etaMinutes(miles: number, mph: number = DEFAULT_BOAT_MPH): number {
  return Math.max(1, Math.round((miles / mph) * 60));
}

/** "1.2 MI · NE · ~6 MIN" — the instrument line (design.md: mono for numbers boaters act on). */
export function navDataLine(from: LatLng, to: LatLng, mph: number = DEFAULT_BOAT_MPH): string {
  const mi = distanceMiles(from, to);
  const brg = bearingDegrees(from, to);
  const distStr = mi >= 10 ? mi.toFixed(0) : mi.toFixed(1);
  return `${distStr} MI · ${compassPoint(brg)} · ~${etaMinutes(mi, mph)} MIN`;
}

export const ARRIVED_MILES = 100 / 1609.34; // <100 m = arrived (PRD § UI/UX)

export function hasArrived(from: LatLng, to: LatLng): boolean {
  return distanceMiles(from, to) < ARRIVED_MILES;
}
