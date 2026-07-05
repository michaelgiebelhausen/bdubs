// Set Sail / Dock lifecycle + the two switches (TASK-015/016/019).
import { useEffect, useRef } from "react";
import { Alert } from "react-native";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "../lib/supabase";
import { currentPosition, requestLocationPermission, startBeacon } from "../lib/location";
import { strings } from "../lib/strings";
import type { Intent, LiveSession, Visibility } from "../types/database";
import { useSession } from "./useSession";
import { useProfile } from "./useProfile";

const KEY = ["liveSession"];

export function useLiveSession() {
  const { userId } = useSession();
  const { profile } = useProfile();
  const qc = useQueryClient();
  const stopBeacon = useRef<(() => void) | null>(null);

  const { data: live } = useQuery({
    queryKey: KEY,
    enabled: !!userId,
    queryFn: async (): Promise<LiveSession | null> => {
      const { data, error } = await supabase
        .from("sessions")
        .select("*")
        .eq("profile_id", userId!)
        .is("ended_at", null)
        .maybeSingle();
      if (error) throw error;
      return data;
    },
  });

  // Beacon follows the live session.
  useEffect(() => {
    let cancelled = false;
    async function manage() {
      if (live && !stopBeacon.current) {
        const stop = await startBeacon(live.id);
        if (cancelled) stop();
        else stopBeacon.current = stop;
      } else if (!live && stopBeacon.current) {
        stopBeacon.current();
        stopBeacon.current = null;
      }
    }
    manage();
    return () => {
      cancelled = true;
    };
  }, [live?.id]);

  useEffect(
    () => () => {
      stopBeacon.current?.();
    },
    [],
  );

  const setSail = useMutation({
    mutationFn: async () => {
      if (!userId || !profile?.home_lake_id) throw new Error(strings.common.genericError);
      const ok = await requestLocationPermission();
      if (!ok) throw new Error(strings.map.stealthNote);
      const pos = await currentPosition();
      // End any prior live session (unique index would reject a second one).
      await supabase
        .from("sessions")
        .update({ ended_at: new Date().toISOString(), end_reason: "manual" })
        .eq("profile_id", userId)
        .is("ended_at", null);
      const { error } = await supabase.from("sessions").insert({
        profile_id: userId,
        lake_id: profile.home_lake_id,
        lat: pos?.lat ?? null,
        lng: pos?.lng ?? null,
      });
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: KEY }),
    onError: (e) => Alert.alert(strings.common.genericError, (e as Error).message),
  });

  const dock = useMutation({
    mutationFn: async () => {
      if (!live) return;
      const { error } = await supabase
        .from("sessions")
        .update({ ended_at: new Date().toISOString(), end_reason: "manual" })
        .eq("id", live.id);
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: KEY }),
  });

  const updateSwitches = useMutation({
    mutationFn: async (patch: { visibility?: Visibility; intent?: Intent; seats_available?: number | null }) => {
      if (!live) return;
      const { error } = await supabase.from("sessions").update(patch).eq("id", live.id);
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: KEY }),
  });

  return { live: live ?? null, setSail, dock, updateSwitches };
}
