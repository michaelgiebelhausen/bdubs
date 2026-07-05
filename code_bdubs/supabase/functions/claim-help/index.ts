// Atomic single-winner claim (FR-009, TASK-031): first writer wins, loser 409s.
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
  const userId = userData.user?.id;
  if (!userId) return json({ error: "Unauthorized", code: "UNAUTHORIZED" }, 401);

  const parsed = Schema.safeParse(await req.json().catch(() => ({})));
  if (!parsed.success) return json({ error: "Bad request", code: "BAD_REQUEST" }, 422);

  // Atomic: UPDATE ... WHERE status still open. Row count 0 = somebody beat you.
  const { data: claimed, error } = await admin
    .from("help_requests")
    .update({ status: "claimed", claimed_by: userId, claimed_at: new Date().toISOString() })
    .eq("id", parsed.data.requestId)
    .in("status", ["open_squads", "open_lake"])
    .neq("requester_id", userId)
    .select()
    .maybeSingle();

  if (error) return json({ error: error.message, code: "DB_ERROR" }, 500);
  if (!claimed) return json({ error: "Somebody's already on it.", code: "ALREADY_CLAIMED" }, 409);

  const [{ data: requester }, { data: helper }] = await Promise.all([
    admin.from("profiles").select("expo_push_token").eq("id", claimed.requester_id).single(),
    admin.from("profiles").select("display_name").eq("id", userId).single(),
  ]);
  if (requester?.expo_push_token) {
    await sendPushes(admin, [
      {
        to: requester.expo_push_token,
        title: `${helper?.display_name ?? "A BDubber"} has got you`,
        body: "Watch their pin — somebody's coming.",
        data: { url: `/help/${claimed.id}` },
      },
    ]);
  }

  return json({ claimed: true }, 200);
});
