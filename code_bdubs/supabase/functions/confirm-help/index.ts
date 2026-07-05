// The one-tap 👍 (FR-010, TASK-034): confirm_help() RPC does the atomic
// minting (beers + vouch + rep); this function adds the celebration push.
import { createClient } from "npm:@supabase/supabase-js@2";
import { z } from "npm:zod";
import { corsHeaders, json, sendPushes } from "../_shared/push.ts";

const Schema = z.object({ requestId: z.string().uuid() });

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders() });

  const admin = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
  const authed = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_ANON_KEY")!, {
    global: { headers: { Authorization: req.headers.get("Authorization") ?? "" } },
  });
  const { data: userData } = await authed.auth.getUser();
  if (!userData.user?.id) return json({ error: "Unauthorized", code: "UNAUTHORIZED" }, 401);

  const parsed = Schema.safeParse(await req.json().catch(() => ({})));
  if (!parsed.success) return json({ error: "Bad request", code: "BAD_REQUEST" }, 422);

  // RPC runs as the CALLER via the authed client so auth.uid() is the requester.
  const { data, error } = await authed.rpc("confirm_help", { p_request: parsed.data.requestId });
  if (error) {
    const code = error.message.includes("NOT_YOUR_REQUEST")
      ? "FORBIDDEN"
      : error.message.includes("NOT_CONFIRMABLE")
        ? "NOT_CONFIRMABLE"
        : "DB_ERROR";
    return json({ error: error.message, code }, code === "DB_ERROR" ? 500 : 409);
  }

  const result = data as { cooler: string; amount: number; helper: string };
  const { data: helper } = await admin
    .from("profiles")
    .select("expo_push_token")
    .eq("id", result.helper)
    .single();
  if (helper?.expo_push_token) {
    await sendPushes(admin, [
      {
        to: helper.expo_push_token,
        title: `🍺 +${result.amount} beers`,
        body: "They vouched for you. Cooler's filling up.",
        data: { url: "/(tabs)/profile" },
      },
    ]);
  }

  return json({ beers: { cooler: result.cooler, amount: result.amount } }, 200);
});
