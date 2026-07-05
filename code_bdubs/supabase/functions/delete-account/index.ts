// Full account deletion (TASK-065, App Store requirement): storage + auth user
// (profiles and children cascade via FKs). No takebacks.
import { createClient } from "npm:@supabase/supabase-js@2";
import { corsHeaders, json } from "../_shared/push.ts";

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders() });

  const admin = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
  const authed = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_ANON_KEY")!, {
    global: { headers: { Authorization: req.headers.get("Authorization") ?? "" } },
  });
  const { data: userData } = await authed.auth.getUser();
  const userId = userData.user?.id;
  if (!userId) return json({ error: "Unauthorized", code: "UNAUTHORIZED" }, 401);

  // Storage cleanup: both buckets, everything under {userId}/.
  for (const bucket of ["profile-photos", "spot-stories"] as const) {
    const { data: objects } = await admin.storage.from(bucket).list(userId, { limit: 1000 });
    if (objects && objects.length > 0) {
      await admin.storage.from(bucket).remove(objects.map((o) => `${userId}/${o.name}`));
    }
  }

  // End any live session first so the map is honest immediately.
  await admin
    .from("sessions")
    .update({ ended_at: new Date().toISOString(), end_reason: "manual" })
    .eq("profile_id", userId)
    .is("ended_at", null);

  const { error } = await admin.auth.admin.deleteUser(userId);
  if (error) return json({ error: error.message, code: "DB_ERROR" }, 500);

  return json({ ok: true }, 200);
});
