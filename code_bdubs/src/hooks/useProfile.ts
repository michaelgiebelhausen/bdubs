// Profile fetch + onboarding gate (TASK-008).
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "../lib/supabase";
import type { Profile } from "../types/database";
import { useSession } from "./useSession";

export function isOnboardingComplete(p: Profile | null | undefined): boolean {
  return !!p && p.display_name !== null && p.class_year !== null && p.tos_version_accepted !== null;
}

export function useProfile(profileId?: string) {
  const { userId } = useSession();
  const id = profileId ?? userId;

  const query = useQuery({
    queryKey: ["profile", id],
    enabled: !!id,
    queryFn: async (): Promise<Profile | null> => {
      const { data, error } = await supabase.from("profiles").select("*").eq("id", id!).maybeSingle();
      if (error) throw error;
      return data;
    },
  });

  return { ...query, profile: query.data ?? null, isOwn: id === userId };
}

export function useInvalidateProfile() {
  const qc = useQueryClient();
  return (id: string) => qc.invalidateQueries({ queryKey: ["profile", id] });
}
