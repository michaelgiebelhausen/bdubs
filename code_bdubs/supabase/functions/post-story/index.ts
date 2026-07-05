// Post the scene (TASK-048, FR-019): GPS-gated, row only after storage confirm,
// 1 scout beer per spot per day.
import { createClient } from "npm:@supabase/supabase-js@2";
import { z } from "npm:zod";
import { corsHeaders, json } from "../_shared/push.ts";

const Schema = z.object({
  lat: z.number().min(-90).max(90),
  lng: z.number().min(-180).max(180),
  storagePath: z.string().min(3).max(300), // client uploads first; row after confirm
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
  const { lat, lng, storagePath } = parsed.data;

  if (!storagePath.startsWith(`${userId}/`)) {
    return json({ error: "Bad path", code: "BAD_REQUEST" }, 422);
  }

  // The GPS gate: a green pin is proof of life, never marketing.
  const { data: allowed } = await admin.rpc("can_post_story", { p_user: userId, p_lat: lat, p_lng: lng });
  if (!allowed) {
    // Clean up the orphaned upload.
    await admin.storage.from("spot-stories").remove([storagePath]);
    return json({ error: "You can only post the scene you're actually at.", code: "NOT_AT_SPOT" }, 403);
  }

  // Confirm the object actually exists before creating the row (no orphans).
  const { data: signed } = await admin.storage.from("spot-stories").createSignedUrl(storagePath, 60);
  if (!signed) return json({ error: "Upload didn't land — try again.", code: "NO_OBJECT" }, 422);

  const { data: profile } = await admin.from("profiles").select("home_lake_id").eq("id", userId).single();
  const { data: story, error } = await admin
    .from("spot_stories")
    .insert({ profile_id: userId, lake_id: profile!.home_lake_id, lat, lng, storage_path: storagePath })
    .select()
    .single();
  if (error) return json({ error: error.message, code: "DB_ERROR" }, 500);

  // 1 scout beer, capped one per spot (~110m rounding) per day (FR-019).
  const spotLat = lat.toFixed(3);
  const spotLng = lng.toFixed(3);
  const { data: todays } = await admin
    .from("spot_stories")
    .select("id, lat, lng")
    .eq("profile_id", userId)
    .gte("created_at", new Date(Date.now() - 86_400_000).toISOString())
    .neq("id", story.id);
  const alreadyEarnedHere = (todays ?? []).some(
    (s) => s.lat.toFixed(3) === spotLat && s.lng.toFixed(3) === spotLng,
  );
  let beerEarned = false;
  if (!alreadyEarnedHere) {
    const { error: beerErr } = await admin.from("beer_awards").insert({
      profile_id: userId,
      cooler: "scout",
      amount: 1,
      source_type: "spot_story",
      source_id: story.id,
    });
    beerEarned = !beerErr;
  }

  return json({ storyId: story.id, beerEarned }, 201);
});
