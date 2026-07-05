// Ride matching data (TASK-040/041/042): rider-initiated only.
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase, invokeFn } from "../lib/supabase";
import type { LiveSession, Profile, RideRequest, Trip } from "../types/database";
import { useProfile } from "./useProfile";
import { useSession } from "./useSession";

export type CaptainListing = LiveSession & {
  profile: Pick<Profile, "display_name" | "class_year" | "school_name" | "rep_count" | "boat_name"> | null;
  mutuals: number;
};

/** Boats flying "Looking for crew" on my lake, with social proof (FR-015). */
export function useCrewSeekingBoats() {
  const { profile } = useProfile();
  const { userId } = useSession();
  return useQuery({
    queryKey: ["crewBoats", profile?.home_lake_id],
    enabled: !!profile?.home_lake_id,
    refetchInterval: 30_000,
    queryFn: async (): Promise<CaptainListing[]> => {
      const { data, error } = await supabase
        .from("sessions")
        .select("*, profile:profiles(display_name, class_year, school_name, rep_count, boat_name)")
        .eq("lake_id", profile!.home_lake_id!)
        .eq("intent", "looking_for_crew")
        .is("ended_at", null)
        .neq("profile_id", userId!);
      if (error) throw error;
      const rows = (data as unknown as Omit<CaptainListing, "mutuals">[]) ?? [];
      // Social proof per captain ("2 of your squadmates have sailed with him").
      const withMutuals = await Promise.all(
        rows.map(async (r) => {
          const { data: m } = await supabase.rpc("mutual_squad_count", { p_other: r.profile_id });
          return { ...r, mutuals: m ?? 0 };
        }),
      );
      return withMutuals;
    },
  });
}

export function useRequestRide() {
  const { userId } = useSession();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (input: { captainSessionId: string; groupSize: number }) => {
      const { error } = await supabase.from("ride_requests").insert({
        rider_id: userId!,
        captain_session_id: input.captainSessionId,
        group_size: input.groupSize,
      });
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["myRideRequests"] }),
  });
}

export function useMyRideRequests() {
  const { userId } = useSession();
  return useQuery({
    queryKey: ["myRideRequests", userId],
    enabled: !!userId,
    refetchInterval: 20_000,
    queryFn: async (): Promise<RideRequest[]> => {
      const { data, error } = await supabase
        .from("ride_requests")
        .select("*")
        .eq("rider_id", userId!)
        .in("status", ["pending", "accepted"])
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data ?? [];
    },
  });
}

/** Incoming requests against MY live session (captain side). */
export function useIncomingRideRequests() {
  const { userId } = useSession();
  return useQuery({
    queryKey: ["incomingRides", userId],
    enabled: !!userId,
    refetchInterval: 20_000,
    queryFn: async () => {
      const { data: mySession } = await supabase
        .from("sessions")
        .select("id")
        .eq("profile_id", userId!)
        .is("ended_at", null)
        .maybeSingle();
      if (!mySession) return [];
      const { data, error } = await supabase
        .from("ride_requests")
        .select("*, rider:profiles!ride_requests_rider_id_fkey(display_name, class_year, school_name, rep_count)")
        .eq("captain_session_id", mySession.id)
        .eq("status", "pending");
      if (error) throw error;
      return data ?? [];
    },
  });
}

export function useRespondRide() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: { rideRequestId: string; action: "accept" | "decline" | "didnt_board" | "end_trip" }) =>
      invokeFn<{ tripId?: string }>("respond-ride", input),
    onSettled: () => {
      qc.invalidateQueries({ queryKey: ["incomingRides"] });
      qc.invalidateQueries({ queryKey: ["myRideRequests"] });
    },
  });
}

export type TripFull = Trip & {
  rider: Pick<Profile, "display_name"> | null;
  captain: Pick<Profile, "display_name"> | null;
};

export function useTrip(id: string | null) {
  return useQuery({
    queryKey: ["trip", id],
    enabled: !!id,
    refetchInterval: 15_000, // watcher's live view
    queryFn: async (): Promise<TripFull | null> => {
      const { data, error } = await supabase
        .from("trips")
        .select(
          "*, rider:profiles!trips_rider_id_fkey(display_name), captain:profiles!trips_captain_id_fkey(display_name)",
        )
        .eq("id", id!)
        .maybeSingle();
      if (error) throw error;
      return data as unknown as TripFull | null;
    },
  });
}

/** Rider's live position for the watcher's eyes (TASK-042). */
export function useRiderPosition(riderId: string | null) {
  return useQuery({
    queryKey: ["riderPos", riderId],
    enabled: !!riderId,
    refetchInterval: 15_000,
    queryFn: async () => {
      const { data } = await supabase
        .from("sessions")
        .select("lat, lng")
        .eq("profile_id", riderId!)
        .is("ended_at", null)
        .maybeSingle();
      return data && data.lat !== null && data.lng !== null ? { lat: data.lat, lng: data.lng } : null;
    },
  });
}
