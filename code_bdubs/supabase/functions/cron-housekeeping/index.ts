// Drains push_queue → Expo push API; nulls stale tokens on DeviceNotRegistered.
// Invoked every minute by pg_cron via pg_net (see migration 0006 comments).
// Guarded by CRON_SECRET (verify_jwt = false in config.toml).
import { createClient } from "npm:@supabase/supabase-js@2";

const EXPO_PUSH_URL = "https://exp.host/--/api/v2/push/send";

Deno.serve(async (req) => {
  const secret = Deno.env.get("CRON_SECRET");
  if (secret && req.headers.get("x-cron-secret") !== secret) {
    return new Response(JSON.stringify({ error: "forbidden" }), { status: 403 });
  }

  const admin = createClient(
    Deno.env.get("SUPABASE_URL")!,
    Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
  );

  // Also run the DB housekeeping in case the pure-SQL cron isn't scheduled.
  await admin.rpc("run_housekeeping");

  const { data: queued } = await admin
    .from("push_queue")
    .select("*")
    .is("sent_at", null)
    .order("created_at")
    .limit(100);

  if (!queued || queued.length === 0) {
    return new Response(JSON.stringify({ sent: 0 }), { status: 200 });
  }

  const messages = queued.map((q) => ({
    to: q.expo_token,
    title: q.title,
    body: q.body,
    data: q.data,
    sound: "default",
  }));

  const res = await fetch(EXPO_PUSH_URL, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(messages),
  });
  const receipts = (await res.json()) as { data?: { status: string; details?: { error?: string } }[] };

  const deadTokens: string[] = [];
  receipts.data?.forEach((r, i) => {
    if (r.status === "error" && r.details?.error === "DeviceNotRegistered") {
      deadTokens.push(queued[i].expo_token);
    }
  });
  if (deadTokens.length > 0) {
    await admin.from("profiles").update({ expo_push_token: null }).in("expo_push_token", deadTokens);
  }

  await admin
    .from("push_queue")
    .update({ sent_at: new Date().toISOString() })
    .in("id", queued.map((q) => q.id));

  return new Response(JSON.stringify({ sent: queued.length, dead: deadTokens.length }), { status: 200 });
});
