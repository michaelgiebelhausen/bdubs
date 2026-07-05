// Shared Expo push sender for edge functions (TASK-027).
import type { SupabaseClient } from "npm:@supabase/supabase-js@2";

const EXPO_PUSH_URL = "https://exp.host/--/api/v2/push/send";

export type PushMessage = {
  to: string;
  title: string;
  body: string;
  data?: Record<string, unknown>;
};

/** Fire-and-forget immediate pushes; nulls dead tokens. Never throws. */
export async function sendPushes(admin: SupabaseClient, messages: PushMessage[]): Promise<void> {
  if (messages.length === 0) return;
  try {
    const res = await fetch(EXPO_PUSH_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(messages.map((m) => ({ ...m, sound: "default" }))),
    });
    const receipts = (await res.json()) as {
      data?: { status: string; details?: { error?: string } }[];
    };
    const dead: string[] = [];
    receipts.data?.forEach((r, i) => {
      if (r.status === "error" && r.details?.error === "DeviceNotRegistered") dead.push(messages[i].to);
    });
    if (dead.length > 0) {
      await admin.from("profiles").update({ expo_push_token: null }).in("expo_push_token", dead);
    }
  } catch (e) {
    console.error("push send failed:", (e as Error).message);
  }
}

export function corsHeaders(): Record<string, string> {
  return {
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  };
}

export function json(body: unknown, status: number): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders(), "Content-Type": "application/json" },
  });
}
