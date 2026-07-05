// Foreground-only location beacon (TASK-015). Never background tracking —
// the session model is the privacy model. 15–30s / 50m throttle per PRD.
import * as Location from "expo-location";
import { supabase } from "./supabase";

export async function requestLocationPermission(): Promise<boolean> {
  const { status } = await Location.requestForegroundPermissionsAsync();
  return status === "granted";
}

export async function currentPosition(): Promise<{ lat: number; lng: number } | null> {
  try {
    const pos = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
    return { lat: pos.coords.latitude, lng: pos.coords.longitude };
  } catch {
    return null;
  }
}

/**
 * Starts the beacon for a live session. Returns a stop function.
 * distanceInterval 50m OR timeInterval 20s, whichever first (battery budget:
 * ≤8%/hr — PRD § Performance).
 */
export async function startBeacon(sessionId: string): Promise<() => void> {
  const sub = await Location.watchPositionAsync(
    {
      accuracy: Location.Accuracy.Balanced,
      timeInterval: 20_000,
      distanceInterval: 50,
    },
    async (pos) => {
      await supabase
        .from("sessions")
        .update({ lat: pos.coords.latitude, lng: pos.coords.longitude })
        .eq("id", sessionId)
        .is("ended_at", null);
    },
  );
  return () => sub.remove();
}

export async function headingWatcher(onHeading: (deg: number) => void): Promise<() => void> {
  const sub = await Location.watchHeadingAsync((h) => {
    onHeading(h.trueHeading >= 0 ? h.trueHeading : h.magHeading);
  });
  return () => sub.remove();
}
