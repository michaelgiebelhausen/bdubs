// Match-scoped chat (FR-016, TASK-036): exists ONLY inside an active help
// request or accepted ride. RLS restricts to participants; no DMs anywhere.
import { useEffect } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "../lib/supabase";
import type { MatchMessage } from "../types/database";
import { useSession } from "./useSession";

export function useMatchChat(contextType: "help" | "ride", contextId: string | null) {
  const { userId } = useSession();
  const qc = useQueryClient();
  const key = ["chat", contextType, contextId];

  const query = useQuery({
    queryKey: key,
    enabled: !!contextId,
    queryFn: async (): Promise<MatchMessage[]> => {
      const { data, error } = await supabase
        .from("match_messages")
        .select("*")
        .eq("context_type", contextType)
        .eq("context_id", contextId!)
        .order("created_at");
      if (error) throw error;
      return data ?? [];
    },
  });

  useEffect(() => {
    if (!contextId) return;
    const channel = supabase
      .channel(`chat:${contextType}:${contextId}`)
      .on(
        "postgres_changes",
        { event: "INSERT", schema: "public", table: "match_messages", filter: `context_id=eq.${contextId}` },
        () => qc.invalidateQueries({ queryKey: key }),
      )
      .subscribe();
    return () => {
      supabase.removeChannel(channel);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [contextId, contextType]);

  const send = useMutation({
    mutationFn: async (body: string) => {
      if (!userId || !contextId || body.trim().length === 0) return;
      const { error } = await supabase.from("match_messages").insert({
        context_type: contextType,
        context_id: contextId,
        sender_id: userId,
        body: body.trim().slice(0, 500),
      });
      if (error) throw error;
    },
    onSettled: () => qc.invalidateQueries({ queryKey: key }),
  });

  return { messages: query.data ?? [], send, myId: userId };
}
