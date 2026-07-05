// The scene layer (TASK-050/053/054): fresh stories → green spots, hazards,
// business pins. Spot key = lat/lng rounded to ~110m.
import { useEffect } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase, invokeFn } from "../lib/supabase";
import { currentPosition } from "../lib/location";
import { pickImage, processPhoto, uploadToBucket, signedUrl } from "../lib/photos";
import { distanceMiles } from "../lib/geo";
import type { BusinessPin, Hazard, SpotStory } from "../types/database";
import { useSession } from "./useSession";

export const spotKey = (lat: number, lng: number) => `${lat.toFixed(3)},${lng.toFixed(3)}`;
export const parseSpotKey = (key: string) => {
  const [lat, lng] = key.split(",").map(Number);
  return { lat, lng };
};

const GREEN_WINDOW_MS = 3 * 60 * 60 * 1000; // config green_pin_window_hours default

export type StoryWithUrl = SpotStory & {
  url: string | null;
  poster: { display_name: string | null; class_year: number | null } | null;
};

export function useLakeStories(lakeId: string | null) {
  const qc = useQueryClient();
  const query = useQuery({
    queryKey: ["stories", lakeId],
    enabled: !!lakeId,
    refetchInterval: 60_000,
    queryFn: async (): Promise<StoryWithUrl[]> => {
      const { data, error } = await supabase
        .from("spot_stories")
        .select("*, poster:profiles(display_name, class_year)")
        .eq("lake_id", lakeId!)
        .order("created_at", { ascending: false });
      if (error) throw error;
      return Promise.all(
        ((data as unknown as (SpotStory & { poster: StoryWithUrl["poster"] })[]) ?? []).map(async (s) => ({
          ...s,
          url: await signedUrl("spot-stories", s.storage_path),
        })),
      );
    },
  });

  useEffect(() => {
    if (!lakeId) return;
    const channel = supabase
      .channel(`stories:${lakeId}`)
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "spot_stories", filter: `lake_id=eq.${lakeId}` },
        () => qc.invalidateQueries({ queryKey: ["stories", lakeId] }),
      )
      .subscribe();
    return () => {
      supabase.removeChannel(channel);
    };
  }, [lakeId, qc]);

  return query;
}

/** Spot keys with a story fresh enough to glow green (FR-019). */
export function greenSpots(stories: SpotStory[]): Set<string> {
  const cutoff = Date.now() - GREEN_WINDOW_MS;
  const green = new Set<string>();
  for (const s of stories) {
    if (!s.hidden && new Date(s.created_at).getTime() > cutoff) green.add(spotKey(s.lat, s.lng));
  }
  return green;
}

/** Stories belonging to a spot: within ~0.2mi of the spot key point. */
export function storiesForSpot(stories: StoryWithUrl[], key: string): StoryWithUrl[] {
  const point = parseSpotKey(key);
  return stories.filter((s) => distanceMiles(point, { lat: s.lat, lng: s.lng }) < 0.2);
}

export function usePostStory() {
  const { userId } = useSession();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ useCamera }: { useCamera: boolean }) => {
      if (!userId) throw new Error("no user");
      const uri = await pickImage(useCamera);
      if (!uri) return null;
      const pos = await currentPosition();
      if (!pos) throw new Error("No GPS fix — hang on a second and retry.");
      const processed = await processPhoto(uri); // resize + EXIF strip
      const storagePath = await uploadToBucket("spot-stories", userId, processed);
      return invokeFn<{ storyId: string; beerEarned: boolean }>("post-story", {
        lat: pos.lat,
        lng: pos.lng,
        storagePath,
      });
    },
    onSettled: () => qc.invalidateQueries({ queryKey: ["stories"] }),
  });
}

export function useHazards(lakeId: string | null) {
  return useQuery({
    queryKey: ["hazards", lakeId],
    enabled: !!lakeId,
    staleTime: 300_000,
    queryFn: async (): Promise<Hazard[]> => {
      const { data, error } = await supabase.from("hazards").select("*").eq("lake_id", lakeId!);
      if (error) throw error;
      return data ?? [];
    },
  });
}

export function useAddHazard() {
  const { userId } = useSession();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (input: { lat: number; lng: number; kind: string; note?: string; lakeId: string }) => {
      const { error } = await supabase.from("hazards").insert({
        profile_id: userId!,
        lake_id: input.lakeId,
        lat: input.lat,
        lng: input.lng,
        kind: input.kind,
        note: input.note ?? null,
      });
      if (error) throw error;
    },
    onSettled: (_d, _e, v) => qc.invalidateQueries({ queryKey: ["hazards", v.lakeId] }),
  });
}

export function useBusinessPins(lakeId: string | null) {
  return useQuery({
    queryKey: ["business", lakeId],
    enabled: !!lakeId,
    staleTime: 600_000,
    queryFn: async (): Promise<BusinessPin[]> => {
      const { data, error } = await supabase.from("business_pins").select("*").eq("lake_id", lakeId!).eq("active", true);
      if (error) throw error;
      return data ?? [];
    },
  });
}
