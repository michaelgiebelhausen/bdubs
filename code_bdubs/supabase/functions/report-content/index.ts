// Report → auto-hide at threshold → founder queue (TASK-056, FR-023).
// Poster is never notified. Moderate dangers, not vibes.
import { createClient } from "npm:@supabase/supabase-js@2";
import { z } from "npm:zod";
import { corsHeaders, json } from "../_shared/push.ts";

const Schema = z.object({
  targetType: z.enum(["story", "profile", "message"]),
  targetId: z.string().uuid(),
  reason: z.string().max(280).optional(),
});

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
  const { targetType, targetId, reason } = parsed.data;

  const { error } = await admin.from("reports").insert({
    reporter_id: userId,
    target_type: targetType,
    target_id: targetId,
    reason: reason ?? null,
  });
  // Duplicate report from the same person: quietly OK.
  if (error && error.code !== "23505") return json({ error: error.message, code: "DB_ERROR" }, 500);

  if (targetType === "story" && !error) {
    const { count } = await admin
      .from("reports")
      .select("id", { count: "exact", head: true })
      .eq("target_type", "story")
      .eq("target_id", targetId);
    const { data: cfg } = await admin.from("config").select("value").eq("key", "report_autohide_threshold").single();
    const threshold = Number(cfg?.value ?? 3);
    await admin
      .from("spot_stories")
      .update({ report_count: count ?? 0, hidden: (count ?? 0) >= threshold })
      .eq("id", targetId);
  }

  return json({ ok: true }, 200);
});
