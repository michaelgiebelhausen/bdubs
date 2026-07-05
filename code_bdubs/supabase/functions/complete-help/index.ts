// Helper taps Done (TASK-034): marks completed, prompts the requester's 👍.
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

  const { data: updated } = await admin
    .from("help_requests")
    .update({ status: "completed", completed_at: new Date().toISOString() })
    .eq("id", parsed.data.requestId)
    .eq("claimed_by", userId)
    .eq("status", "claimed")
    .select()
    .maybeSingle();

  if (!updated) return json({ error: "Nothing to complete", code: "NOT_CLAIMER" }, 409);

  const [{ data: requester }, { data: helper }] = await Promise.all([
    admin.from("profiles").select("expo_push_token").eq("id", updated.requester_id).single(),
    admin.from("profiles").select("display_name").eq("id", userId).single(),
  ]);
  if (requester?.expo_push_token) {
    await sendPushes(admin, [
      {
        to: requester.expo_push_token,
        title: `Did ${helper?.display_name ?? "your helper"} get you sorted?`,
        body: "One tap says thanks — beers on the club.",
        data: { url: `/help/${updated.id}` },
      },
    ]);
  }
  return json({ ok: true }, 200);
});
