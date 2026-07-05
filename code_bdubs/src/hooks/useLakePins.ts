// Live pins for the lake (TASK-017): Realtime invalidation with an honest
// polling fallback — the "live" badge degrades to "delayed", never lies.
import { useEffect, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "../lib/supabase";
import type { LiveSession } from "../types/database";
import { useSession } from "./useSession";

export type PinProfile = {
  display_name: string | null;
  class_year: number | null;
  school_name: string;
  rep_count: number;
};
export type Pin = LiveSession & { profile: PinProfile | null };

export function useLakePins(lakeId: string | null, friendsOnly: boolean, squadmateIds: Set<string>) {
  const { userId } = useSession();
  const qc = useQueryClient();
  const [delayed, setDelayed] = useState(false);

  const query = useQuery({
    queryKey: ["lakePins", lakeId],
    enabled: !!lakeId,
    // Honest degradation: poll every 15s when Realtime is down, 60s belt-and-braces otherwise.
    refetchInterval: delayed ? 15_000 : 60_000,
    queryFn: async (): Promise<Pin[]> => {
      const { data, error } = await supabase
        .from("sessions")
        .select("*, profile:profiles(display_name, class_year, school_name, rep_count)")
        .eq("lake_id", lakeId!)
        .is("ended_at", null);
      if (error) throw error;
      return (data as unknown as Pin[]) ?? [];
    },
  });

  useEffect(() => {
    if (!lakeId) return;
    const channel = supabase
      .channel(`sessions:${lakeId}`)
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "sessions", filter: `lake_id=eq.${lakeId}` },
        () => qc.invalidateQueries({ queryKey: ["lakePins", lakeId] }),
      )
      .subscribe((status) => {
        setDelayed(status !== "SUBSCRIBED");
      });
    return () => {
      supabase.removeChannel(channel);
    };
  }, [lakeId, qc]);

  const pins = (query.data ?? []).filter((p) => {
    if (p.lat === null || p.lng === null) return false;
    if (!friendsOnly) return true;
    return p.profile_id === userId || squadmateIds.has(p.profile_id);
  });

  return { pins, delayed, isLoading: query.isLoading, refetch: query.refetch };
}

/** All profile ids sharing any squad with me — feeds the friends-only toggle. */
export function useSquadmateIds() {
  const { userId } = useSession();
  const { data } = useQuery({
    queryKey: ["squadmateIds", userId],
    enabled: !!userId,
    staleTime: 60_000,
    queryFn: async (): Promise<Set<string>> => {
      const { data: mine, error } = await supabase
        .from("squad_members")
        .select("squad_id")
        .eq("profile_id", userId!);
      if (error) throw error;
      const squadIds = (mine ?? []).map((m) => m.squad_id);
      if (squadIds.length === 0) return new Set();
      const { data: members, error: e2 } = await supabase
        .from("squad_members")
        .select("profile_id")
        .in("squad_id", squadIds);
      if (e2) throw e2;
      return new Set((members ?? []).map((m) => m.profile_id));
    },
  });
  return data ?? new Set<string>();
}
