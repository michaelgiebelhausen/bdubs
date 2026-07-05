// Captain responds to a ride request (TASK-041/042/046).
// accept → trip row (+watcher default-on) + chat opens + rider pushed.
// decline → quiet removal, zero drama (by design). Also: didnt_board, end_trip.
import { createClient } from "npm:@supabase/supabase-js@2";
import { z } from "npm:zod";
import { corsHeaders, json, sendPushes } from "../_shared/push.ts";

const Schema = z.object({
  rideRequestId: z.string().uuid(),
  action: z.enum(["accept", "decline", "didnt_board", "end_trip"]),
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
  const { rideRequestId, action } = parsed.data;

  const { data: ride } = await admin
    .from("ride_requests")
    .select("*, session:sessions(profile_id, seats_available)")
    .eq("id", rideRequestId)
    .single();
  if (!ride) return json({ error: "Not found", code: "NOT_FOUND" }, 404);

  const captainId = (ride.session as unknown as { profile_id: string }).profile_id;
  const isCaptain = captainId === userId;
  const isRider = ride.rider_id === userId;

  if (action === "accept" || action === "decline" || action === "didnt_board") {
    if (!isCaptain) return json({ error: "Not your boat", code: "FORBIDDEN" }, 403);
  }

  if (action === "decline") {
    await admin
      .from("ride_requests")
      .update({ status: "declined", responded_at: new Date().toISOString() })
      .eq("id", rideRequestId)
      .eq("status", "pending");
    return json({ ok: true }, 200); // no push — declines are silent
  }

  if (action === "accept") {
    const { data: accepted } = await admin
      .from("ride_requests")
      .update({ status: "accepted", responded_at: new Date().toISOString() })
      .eq("id", rideRequestId)
      .eq("status", "pending")
      .select()
      .maybeSingle();
    if (!accepted) return json({ error: "Already handled", code: "CONFLICT" }, 409);

    // Trip record with the rider's default watcher — default ON (FR-012/013).
    const { data: rider } = await admin
      .from("profiles")
      .select("default_watcher_id, display_name, expo_push_token")
      .eq("id", ride.rider_id)
      .single();

    const { data: trip } = await admin
      .from("trips")
      .insert({
        rider_id: ride.rider_id,
        captain_id: captainId,
        ride_request_id: rideRequestId,
        watcher_profile_id: rider?.default_watcher_id ?? null,
      })
      .select()
      .single();

    const pushes = [];
    if (rider?.expo_push_token) {
      pushes.push({
        to: rider.expo_push_token,
        title: "You're on the boat 🛥️",
        body: "Chat's open — coordinate the pickup.",
        data: { url: `/trip/${trip!.id}` },
      });
    }
    if (rider?.default_watcher_id) {
      const { data: watcher } = await admin
        .from("profiles")
        .select("expo_push_token")
        .eq("id", rider.default_watcher_id)
        .single();
      if (watcher?.expo_push_token) {
        pushes.push({
          to: watcher.expo_push_token,
          title: `${rider.display_name ?? "Your friend"} boarded a boat`,
          body: "You're their trip watcher — tap to keep an eye on the ride.",
          data: { url: `/trip/${trip!.id}` },
        });
      }
    }
    await sendPushes(admin, pushes);
    return json({ tripId: trip!.id }, 200);
  }

  if (action === "didnt_board") {
    await admin.from("trips").update({ ended_at: new Date().toISOString() }).eq("ride_request_id", rideRequestId);
    await admin.from("ride_requests").update({ status: "cancelled" }).eq("id", rideRequestId);
    return json({ ok: true }, 200);
  }

  // end_trip: either party
  if (!isCaptain && !isRider) return json({ error: "Not your trip", code: "FORBIDDEN" }, 403);
  const { data: trip } = await admin
    .from("trips")
    .update({ ended_at: new Date().toISOString() })
    .eq("ride_request_id", rideRequestId)
    .is("ended_at", null)
    .select()
    .maybeSingle();
  if (trip?.watcher_profile_id) {
    const { data: watcher } = await admin
      .from("profiles")
      .select("expo_push_token")
      .eq("id", trip.watcher_profile_id)
      .single();
    if (watcher?.expo_push_token) {
      await sendPushes(admin, [
        {
          to: watcher.expo_push_token,
          title: "Trip complete",
          body: "They're back at the dock. All good.",
          data: { url: `/trip/${trip.id}` },
        },
      ]);
    }
  }
  await admin.from("ride_requests").update({ status: "completed" }).eq("id", rideRequestId);
  return json({ ok: true }, 200);
});
