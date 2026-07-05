// Hand-written DB types mirroring supabase/migrations (regenerate with
// `supabase gen types typescript` once the project is linked).
// NOTE: type aliases, not interfaces — supabase-js generics require index signatures.

export type Visibility = "stealth" | "squads" | "all_in";
export type Intent = "none" | "looking_for_crew" | "looking_for_ride" | "sober_captain";
export type HelpType = "tow" | "gas" | "mechanical" | "crew_pickup" | "sober_driver" | "dock_me" | "other";
export type HelpStatus = "open_squads" | "open_lake" | "claimed" | "completed" | "confirmed" | "cancelled" | "expired";
export type RideStatus = "pending" | "accepted" | "declined" | "cancelled" | "completed";
export type Cooler = "tow" | "wrench" | "gas" | "shuttle" | "dd" | "scout";

export type Profile = {
  id: string;
  display_name: string | null;
  school_name: string;
  email_domain: string;
  class_year: number | null;
  bio: string | null;
  boat_name: string | null;
  boat_desc: string | null;
  home_lake_id: string | null;
  expo_push_token: string | null;
  rep_count: number;
  tos_version_accepted: string | null;
  is_banned: boolean;
  created_at: string;
};

export type ProfilePhoto = {
  id: string;
  profile_id: string;
  storage_path: string;
  is_boat: boolean;
  sort_order: number;
  created_at: string;
};

export type Lake = {
  id: string;
  name: string;
  slug: string;
  center: unknown; // PostGIS geography — read via lakes_view lat/lng when needed
  bounds: unknown;
  created_at: string;
};

export type Squad = {
  id: string;
  name: string;
  created_by: string;
  invite_code: string;
  created_at: string;
};

export type SquadMember = { squad_id: string; profile_id: string; joined_at: string };

export type LiveSession = {
  id: string;
  profile_id: string;
  lake_id: string;
  visibility: Visibility;
  intent: Intent;
  seats_available: number | null;
  lat: number | null;
  lng: number | null;
  location_updated_at: string | null;
  started_at: string;
  ended_at: string | null;
  end_reason: string | null;
};

export type HelpRequest = {
  id: string;
  requester_id: string;
  lake_id: string;
  type: HelpType;
  note: string | null;
  lat: number;
  lng: number;
  status: HelpStatus;
  trip_id: string | null;
  claimed_by: string | null;
  claimed_at: string | null;
  completed_at: string | null;
  confirmed_at: string | null;
  created_at: string;
};

export type BeerAward = {
  id: string;
  profile_id: string;
  cooler: Cooler;
  amount: number;
  source_type: string;
  source_id: string;
  created_at: string;
};

export type RepVouch = {
  id: string;
  from_profile: string;
  to_profile: string;
  help_request_id: string;
  created_at: string;
};

export type RideRequest = {
  id: string;
  rider_id: string;
  captain_session_id: string;
  group_size: number;
  status: RideStatus;
  created_at: string;
  responded_at: string | null;
};

export type Trip = {
  id: string;
  rider_id: string;
  captain_id: string;
  ride_request_id: string | null;
  watcher_profile_id: string | null;
  boarded_at: string;
  ended_at: string | null;
  dock_me_at: string | null;
};

export type MatchMessage = {
  id: string;
  context_type: "help" | "ride";
  context_id: string;
  sender_id: string;
  body: string;
  created_at: string;
};

export type SpotStory = {
  id: string;
  profile_id: string;
  lake_id: string;
  lat: number;
  lng: number;
  storage_path: string;
  created_at: string;
  expires_at: string;
  hidden: boolean;
  report_count: number;
};

export type Hazard = {
  id: string;
  profile_id: string;
  lake_id: string;
  lat: number;
  lng: number;
  kind: string;
  note: string | null;
  created_at: string;
};

export type BusinessPin = {
  id: string;
  lake_id: string;
  name: string;
  category: string;
  lat: number;
  lng: number;
  blurb: string | null;
  photo_path: string | null;
  link_url: string | null;
  phone: string | null;
  active: boolean;
  created_at: string;
};

export type Report = {
  id: string;
  reporter_id: string;
  target_type: "story" | "profile" | "message";
  target_id: string;
  reason: string | null;
  created_at: string;
};

export type Block = { blocker_id: string; blocked_id: string; created_at: string };

export type ConfigRow = { key: string; value: unknown; updated_at: string };

type TableShape<R> = { Row: R; Insert: Partial<R>; Update: Partial<R>; Relationships: [] };

export type Database = {
  public: {
    Tables: {
      profiles: TableShape<Profile>;
      profile_photos: TableShape<ProfilePhoto>;
      lakes: TableShape<Lake>;
      squads: TableShape<Squad>;
      squad_members: TableShape<SquadMember>;
      sessions: TableShape<LiveSession>;
      help_requests: TableShape<HelpRequest>;
      beer_awards: TableShape<BeerAward>;
      rep_vouches: TableShape<RepVouch>;
      ride_requests: TableShape<RideRequest>;
      trips: TableShape<Trip>;
      match_messages: TableShape<MatchMessage>;
      spot_stories: TableShape<SpotStory>;
      hazards: TableShape<Hazard>;
      business_pins: TableShape<BusinessPin>;
      reports: TableShape<Report>;
      blocks: TableShape<Block>;
      config: TableShape<ConfigRow>;
    };
    Views: Record<string, never>;
    Functions: {
      join_squad: { Args: { p_invite_code: string }; Returns: string };
      squad_preview: {
        Args: { p_invite_code: string };
        Returns: { id: string; name: string; member_count: number }[];
      };
      can_post_story: { Args: { p_user: string; p_lat: number; p_lng: number }; Returns: boolean };
      confirm_help: { Args: { p_request: string }; Returns: unknown };
      run_housekeeping: { Args: Record<string, never>; Returns: unknown };
      live_sessions_for_lake: { Args: { p_lake: string }; Returns: LiveSession[] };
      seeker_counts_for_lake: {
        Args: { p_lake: string };
        Returns: { cluster_lat: number; cluster_lng: number; seeker_count: number }[];
      };
      leaderboard_for_lake: {
        Args: { p_lake: string };
        Returns: {
          profile_id: string;
          display_name: string | null;
          class_year: number | null;
          school_name: string;
          total_beers: number;
          rep_count: number;
          top_cooler: Cooler | null;
        }[];
      };
      cooler_totals: { Args: { p_profile: string }; Returns: { cooler: Cooler; total: number }[] };
      mutual_squad_count: { Args: { p_other: string }; Returns: number };
    };
    Enums: {
      visibility_t: Visibility;
      intent_t: Intent;
      help_type_t: HelpType;
      help_status_t: HelpStatus;
      ride_status_t: RideStatus;
      cooler_t: Cooler;
    };
    CompositeTypes: Record<string, never>;
  };
};
