// Need Help: create / cancel / reopen (FR-007/008, TASK-028/043/044).
// Tiered fan-out: squads first (sober captains first for sober_driver);
// lake-wide widening happens in run_housekeeping after help_widen_minutes.
import { createClient } from "npm:@supabase/supabase-js@2";
import { z } from "npm:zod";
import { corsHeaders, json, sendPushes, type PushMessage } from "../_shared/push.ts";

const CreateSchema = z.object({
  action: z.literal("create").default("create"),
  type: z.enum(["tow", "gas", "mechanical", "crew_pickup", "sober_driver", "dock_me", "other"]),
  note: z.string().max(200).optional(),
  lat: z.number().min(-90).max(90),
  lng: z.number().min(-180).max(180),
  tripId: z.string().uuid().optional(),
});
const ActionSchema = z.object({
  action: z.enum(["cancel", "reopen"]),
  requestId: z.string().uuid(),
});

const TITLES: Record<string, string> = {
  tow: "Tow needed", gas: "Somebody's out of gas", mechanical: "Boat trouble",
  crew_pickup: "Crew needs a pickup", sober_driver: "Sober captain needed",
  dock_me: "Ride to the dock needed", other: "A BDubber needs a hand",
};

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders() });

  const admin = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
  const authed = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_ANON_KEY")!, {
    global: { headers: { Authorization: req.headers.get("Authorization") ?? "" } },
  });
  const { data: userData } = await authed.auth.getUser();
  const userId = userData.user?.id;
  if (!userId) return json({ error: "Unauthorized", code: "UNAUTHORIZED" }, 401);

  const body = await req.json().catch(() => ({}));

  // ---- cancel / reopen ----
  const action = ActionSchema.safeParse(body);
  if (action.success) {
    const { data: r } = await admin.from("help_requests").select("*").eq("id", action.data.requestId).single();
    if (!r || r.requester_id !== userId) return json({ error: "Not your request", code: "FORBIDDEN" }, 403);

    if (action.data.action === "cancel") {
      await admin.from("help_requests").update({ status: "cancelled" }).eq("id", r.id);
      if (r.claimed_by) {
        const { data: helper } = await admin.from("profiles").select("expo_push_token").eq("id", r.claimed_by).single();
        if (helper?.expo_push_token) {
          await sendPushes(admin, [{ to: helper.expo_push_token, title: "Stand down", body: "They got sorted — stand down.", data: { url: `/help/${r.id}` } }]);
        }
      }
      return json({ ok: true }, 200);
    }
    // reopen: flake escape hatch (FR-009) — back to lake-wide + re-ping.
    await admin.from("help_requests").update({ status: "open_lake", claimed_by: null, claimed_at: null }).eq("id", r.id);
    await fanOut(admin, { ...r, status: "open_lake" }, userId, true);
    return json({ ok: true }, 200);
  }

  // ---- create ----
  const parsed = CreateSchema.safeParse(body);
  if (!parsed.success) return json({ error: "That request doesn't look right.", code: "BAD_REQUEST" }, 422);
  const input = parsed.data;

  const { data: profile } = await admin.from("profiles").select("home_lake_id, display_name, is_banned").eq("id", userId).single();
  if (!profile || profile.is_banned) return json({ error: "Account unavailable", code: "FORBIDDEN" }, 403);

  const { data: request, error } = await admin
    .from("help_requests")
    .insert({
      requester_id: userId,
      lake_id: profile.home_lake_id,
      type: input.type,
      note: input.note ?? null,
      lat: input.lat,
      lng: input.lng,
      trip_id: input.tripId ?? null,
    })
    .select()
    .single();

  if (error) {
    if (error.code === "23505") return json({ error: "You've already got an open request.", code: "REQUEST_EXISTS" }, 409);
    return json({ error: error.message, code: "DB_ERROR" }, 500);
  }

  // Dock Me from a trip: silently stamp the record (FR-012/013).
  if (input.type === "dock_me" && input.tripId) {
    await admin.from("trips").update({ dock_me_at: new Date().toISOString() }).eq("id", input.tripId).eq("rider_id", userId);
  }

  await fanOut(admin, request, userId, false);
  return json({ requestId: request.id }, 201);
});

/** Squad-tier ping (sober captains prioritized for sober_driver/dock_me). */
async function fanOut(
  admin: ReturnType<typeof createClient>,
  request: { id: string; lake_id: string; requester_id: string; type: string; status: string },
  userId: string,
  lakeWide: boolean,
): Promise<void> {
  const { data: squadRows } = await admin.from("squad_members").select("squad_id").eq("profile_id", userId);
  const squadIds = (squadRows ?? []).map((s) => s.squad_id);
  let mateIds: string[] = [];
  if (squadIds.length > 0) {
    const { data: mates } = await admin.from("squad_members").select("profile_id").in("squad_id", squadIds);
    mateIds = [...new Set((mates ?? []).map((m) => m.profile_id))].filter((id) => id !== userId);
  }

  // Live members on the lake (tokens + intent for sober-captain priority).
  const { data: liveSessions } = await admin
    .from("sessions")
    .select("profile_id, intent, profile:profiles(expo_push_token)")
    .eq("lake_id", request.lake_id)
    .is("ended_at", null);

  const soberFirst = request.type === "sober_driver" || request.type === "dock_me";
  const targets = (liveSessions ?? [])
    .filter((s) => s.profile_id !== userId)
    .filter((s) => lakeWide || mateIds.includes(s.profile_id) || (soberFirst && s.intent === "sober_captain"))
    .map((s) => ({
      token: (s.profile as unknown as { expo_push_token: string | null } | null)?.expo_push_token,
      sober: s.intent === "sober_captain",
    }))
    .filter((t): t is { token: string; sober: boolean } => !!t.token);

  // Sober captains first in the send order when relevant.
  targets.sort((a, b) => (soberFirst ? Number(b.sober) - Number(a.sober) : 0));

  const messages: PushMessage[] = targets.map((t) => ({
    to: t.token,
    title: TITLES[request.type] ?? TITLES.other,
    body: "Squad first — tap to claim it.",
    data: { url: `/help/${request.id}` },
  }));
  await sendPushes(admin, messages);
}
