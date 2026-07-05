// The trip record + live view (TASK-042/043): rider, captain, and watcher all
// land here. Dock Me lives here as the most normal button in the app.
import { StyleSheet, Text, View, Pressable } from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import Mapbox from "@rnmapbox/maps";
import Ionicons from "@expo/vector-icons/Ionicons";
import { LakeMap } from "../../components/map/LakeMap";
import { ChatThread } from "../../components/ui/ChatThread";
import { PrimaryButton, GhostButton } from "../../components/ui/Button";
import { useTrip, useRiderPosition, useRespondRide } from "../../hooks/useRides";
import { useSession } from "../../hooks/useSession";
import { strings } from "../../lib/strings";
import { color, font, radius, shadow, space, text } from "../../theme";

export default function TripView() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const { userId } = useSession();
  const { data: trip } = useTrip(id ?? null);
  const { data: riderPos } = useRiderPosition(trip?.rider_id ?? null);
  const respond = useRespondRide();

  if (!trip) {
    return (
      <View style={[styles.screen, styles.center]}>
        <Text style={text.body}>{strings.map.finding}</Text>
      </View>
    );
  }

  const isRider = trip.rider_id === userId;
  const isCaptain = trip.captain_id === userId;
  const isWatcher = trip.watcher_profile_id === userId;
  const active = trip.ended_at === null;

  return (
    <View style={styles.screen}>
      <View style={styles.mapWrap}>
        <LakeMap>
          {riderPos ? (
            <Mapbox.PointAnnotation id="rider" coordinate={[riderPos.lng, riderPos.lat]}>
              <View style={styles.riderPin} />
            </Mapbox.PointAnnotation>
          ) : null}
        </LakeMap>
        <Pressable style={styles.back} onPress={() => router.back()} hitSlop={12}>
          <Ionicons name="chevron-back" size={26} color={color.ink} />
        </Pressable>
      </View>

      <View style={styles.panel}>
        <Text style={styles.title}>
          {trip.rider?.display_name ?? "Rider"} ABOARD {trip.captain?.display_name?.toUpperCase() ?? "THE BOAT"}
        </Text>
        <Text style={text.caption}>
          {active ? "Trip in progress — logged with the club." : "Trip complete. Back at the dock."}
          {isWatcher ? " You're the watcher." : ""}
        </Text>

        {active && isRider ? (
          <PrimaryButton
            label={strings.dockMe.button}
            onPress={() => router.push({ pathname: "/help/new", params: { tripId: trip.id } })}
          />
        ) : null}

        {active && (isRider || isCaptain) && trip.ride_request_id ? (
          <>
            <GhostButton
              label="End trip — back at the dock"
              onPress={() => respond.mutate({ rideRequestId: trip.ride_request_id!, action: "end_trip" })}
            />
            <ChatThread contextType="ride" contextId={trip.ride_request_id} />
          </>
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: color.bone },
  center: { alignItems: "center", justifyContent: "center" },
  mapWrap: { height: "40%" },
  back: {
    position: "absolute",
    top: 56,
    left: space.l,
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: color.bone,
    alignItems: "center",
    justifyContent: "center",
    ...shadow.card,
  },
  riderPin: {
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: color.teal,
    borderWidth: 2.5,
    borderColor: color.bone,
  },
  panel: { flex: 1, padding: space.l, gap: space.m },
  title: { fontFamily: font.display, fontSize: 22, color: color.ink },
});
