// Help request state: create (with offline queue), watch one, act on one
// (TASK-029/032/033/037). The offline queue survives restarts via SecureStore.
import { useEffect } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import * as SecureStore from "expo-secure-store";
import { supabase, invokeFn } from "../lib/supabase";
import { currentPosition } from "../lib/location";
import type { HelpRequest, HelpType, Profile } from "../types/database";
import { useSession } from "./useSession";

const QUEUE_KEY = "bdubs.pendingHelpRequest";

export type HelpRequestFull = HelpRequest & {
  requester: Pick<Profile, "display_name" | "class_year" | "rep_count" | "school_name"> | null;
  claimer: Pick<Profile, "display_name" | "class_year" | "rep_count" | "school_name"> | null;
};

export function useCreateHelpRequest() {
  return useMutation({
    mutationFn: async (input: { type: HelpType; note?: string; tripId?: string }) => {
      const pos = await currentPosition();
      const payload = { ...input, lat: pos?.lat ?? 0, lng: pos?.lng ?? 0 };
      try {
        return await invokeFn<{ requestId: string }>("request-help", payload);
      } catch (e) {
        const err = e as Error & { code?: string };
        if (err.code === "REQUEST_EXISTS" || err.code === "FORBIDDEN") throw e;
        // Network-shaped failure: queue it (PRD § Edge Cases — no signal at request time).
        await SecureStore.setItemAsync(QUEUE_KEY, JSON.stringify(payload));
        return { requestId: null, queued: true as const };
      }
    },
  });
}

/** Flush the offline queue on app foreground / reconnect (TASK-059). */
export function useFlushHelpQueue() {
  const qc = useQueryClient();
  useEffect(() => {
    let active = true;
    (async () => {
      const raw = await SecureStore.getItemAsync(QUEUE_KEY);
      if (!raw || !active) return;
      try {
        const payload = JSON.parse(raw) as Record<string, unknown>;
        await invokeFn("request-help", payload);
        await SecureStore.deleteItemAsync(QUEUE_KEY);
        qc.invalidateQueries({ queryKey: ["helpRequest"] });
      } catch {
        // still offline or rejected — leave it queued
      }
    })();
    return () => {
      active = false;
    };
  }, [qc]);
}

export function useHelpRequest(id: string | null) {
  const qc = useQueryClient();

  const query = useQuery({
    queryKey: ["helpRequest", id],
    enabled: !!id,
    refetchInterval: 30_000, // belt-and-braces under flaky Realtime (FR reliability)
    queryFn: async (): Promise<HelpRequestFull | null> => {
      const { data, error } = await supabase
        .from("help_requests")
        .select(
          "*, requester:profiles!help_requests_requester_id_fkey(display_name, class_year, rep_count, school_name), claimer:profiles!help_requests_claimed_by_fkey(display_name, class_year, rep_count, school_name)",
        )
        .eq("id", id!)
        .maybeSingle();
      if (error) throw error;
      return data as unknown as HelpRequestFull | null;
    },
  });

  useEffect(() => {
    if (!id) return;
    const channel = supabase
      .channel(`help:${id}`)
      .on(
        "postgres_changes",
        { event: "UPDATE", schema: "public", table: "help_requests", filter: `id=eq.${id}` },
        () => qc.invalidateQueries({ queryKey: ["helpRequest", id] }),
      )
      .subscribe();
    return () => {
      supabase.removeChannel(channel);
    };
  }, [id, qc]);

  return query;
}

/** Live position of the claimer's session — the converging pin (TASK-033). */
export function useClaimerPosition(claimerId: string | null) {
  return useQuery({
    queryKey: ["claimerPos", claimerId],
    enabled: !!claimerId,
    refetchInterval: 10_000,
    queryFn: async () => {
      const { data } = await supabase
        .from("sessions")
        .select("lat, lng")
        .eq("profile_id", claimerId!)
        .is("ended_at", null)
        .maybeSingle();
      return data && data.lat !== null && data.lng !== null ? { lat: data.lat, lng: data.lng } : null;
    },
  });
}

export function useHelpActions(id: string) {
  const qc = useQueryClient();
  const invalidate = () => qc.invalidateQueries({ queryKey: ["helpRequest", id] });
  return {
    claim: useMutation({
      mutationFn: () => invokeFn("claim-help", { requestId: id }),
      onSettled: invalidate,
    }),
    complete: useMutation({
      mutationFn: () => invokeFn("complete-help", { requestId: id }),
      onSettled: invalidate,
    }),
    confirm: useMutation({
      mutationFn: () => invokeFn<{ beers: { cooler: string; amount: number } }>("confirm-help", { requestId: id }),
      onSettled: invalidate,
    }),
    cancel: useMutation({
      mutationFn: () => invokeFn("request-help", { action: "cancel", requestId: id }),
      onSettled: invalidate,
    }),
    reopen: useMutation({
      mutationFn: () => invokeFn("request-help", { action: "reopen", requestId: id }),
      onSettled: invalidate,
    }),
  };
}

/** Open requests on my lake — urgent pins on the map + push deep-link targets. */
export function useOpenHelpRequests(lakeId: string | null) {
  const { userId } = useSession();
  const qc = useQueryClient();

  const query = useQuery({
    queryKey: ["openHelp", lakeId],
    enabled: !!lakeId,
    refetchInterval: 30_000,
    queryFn: async (): Promise<HelpRequest[]> => {
      const { data, error } = await supabase
        .from("help_requests")
        .select("*")
        .eq("lake_id", lakeId!)
        .in("status", ["open_squads", "open_lake", "claimed"]);
      if (error) throw error;
      return data ?? [];
    },
  });

  useEffect(() => {
    if (!lakeId) return;
    const channel = supabase
      .channel(`openhelp:${lakeId}`)
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "help_requests", filter: `lake_id=eq.${lakeId}` },
        () => qc.invalidateQueries({ queryKey: ["openHelp", lakeId] }),
      )
      .subscribe();
    return () => {
      supabase.removeChannel(channel);
    };
  }, [lakeId, qc]);

  return { requests: (query.data ?? []).filter((r) => r.requester_id !== userId || r.status !== "confirmed") };
}
