// Rider browses crew-seeking boats (TASK-040/041): review the captain, THEN
// request. Captains never browse riders — that asymmetry is the safety model.
import { useState } from "react";
import { FlatList, Pressable, StyleSheet, Text, View } from "react-native";
import { useRouter } from "expo-router";
import Ionicons from "@expo/vector-icons/Ionicons";
import { useCrewSeekingBoats, useRequestRide, useMyRideRequests, type CaptainListing } from "../../hooks/useRides";
import { strings } from "../../lib/strings";
import { color, font, radius, shadow, space, text } from "../../theme";
import { PrimaryButton, GhostButton } from "../../components/ui/Button";

export default function RideBrowse() {
  const router = useRouter();
  const { data: boats = [] } = useCrewSeekingBoats();
  const { data: myRequests = [] } = useMyRideRequests();
  const requestRide = useRequestRide();
  const [selected, setSelected] = useState<CaptainListing | null>(null);
  const [groupSize, setGroupSize] = useState(2);

  const pendingSessionIds = new Set(myRequests.map((r) => r.captain_session_id));

  async function submit() {
    if (!selected) return;
    await requestRide.mutateAsync({ captainSessionId: selected.id, groupSize });
    setSelected(null);
  }

  return (
    <View style={styles.screen}>
      <View style={styles.header}>
        <Pressable onPress={() => router.back()} hitSlop={12}>
          <Ionicons name="chevron-back" size={28} color={color.ink} />
        </Pressable>
        <Text style={text.title}>BOATS WITH SEATS</Text>
      </View>
      <FlatList
        data={boats}
        keyExtractor={(b) => b.id}
        contentContainerStyle={styles.list}
        ListEmptyComponent={<Text style={[text.body, styles.empty]}>{"No open seats right now. Saturday's coming."}</Text>}
        renderItem={({ item }) => {
          const requested = pendingSessionIds.has(item.id);
          return (
            <View style={styles.card}>
              <Pressable onPress={() => router.push(`/member/${item.profile_id}`)}>
                <Text style={styles.captainName}>
                  {item.profile?.display_name ?? "Captain"}{" "}
                  <Text style={text.caption}>
                    {item.profile?.school_name}{" "}
                    {item.profile?.class_year ? `'${String(item.profile.class_year).slice(2)}` : ""}
                  </Text>
                </Text>
                {item.profile?.boat_name ? <Text style={text.label}>⚓ {item.profile.boat_name}</Text> : null}
                <Text style={text.caption}>
                  {strings.ride.seatsOpen(item.seats_available ?? 0)} · ★ {item.profile?.rep_count ?? 0} ·{" "}
                  {strings.ride.mutuals(item.mutuals)}
                </Text>
              </Pressable>
              {requested ? (
                <Text style={styles.requested}>{strings.ride.requested}</Text>
              ) : (
                <PrimaryButton label={strings.ride.request} onPress={() => setSelected(item)} />
              )}
            </View>
          );
        }}
      />

      {selected ? (
        <View style={styles.sheet}>
          <Text style={text.heading}>{strings.ride.groupSize}</Text>
          <View style={styles.stepperRow}>
            {[1, 2, 3, 4, 5, 6].map((n) => (
              <Pressable
                key={n}
                onPress={() => setGroupSize(n)}
                style={[styles.stepChip, groupSize === n && styles.stepChipActive]}
              >
                <Text style={[styles.stepText, groupSize === n && { color: color.bone }]}>{n}</Text>
              </Pressable>
            ))}
          </View>
          {groupSize === 1 ? <Text style={styles.nudge}>{strings.ride.soloNudge}</Text> : null}
          <PrimaryButton label={strings.ride.request} onPress={submit} loading={requestRide.isPending} />
          <GhostButton label={strings.common.cancel} onPress={() => setSelected(null)} />
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: color.bone, paddingTop: space.huge },
  header: { flexDirection: "row", alignItems: "center", gap: space.s, paddingHorizontal: space.l },
  list: { padding: space.l, gap: space.m },
  empty: { textAlign: "center", marginTop: space.xxl, color: color.inkSoft },
  card: {
    borderRadius: radius.card,
    borderWidth: 1,
    borderColor: color.line,
    padding: space.l,
    gap: space.s,
    ...shadow.card,
    backgroundColor: color.bone,
  },
  captainName: { fontFamily: font.bodySemi, fontSize: 18, color: color.ink },
  requested: { fontFamily: font.bodyMedium, fontSize: 15, color: color.teal },
  sheet: {
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: color.bone,
    borderTopLeftRadius: radius.sheet,
    borderTopRightRadius: radius.sheet,
    padding: space.xl,
    gap: space.m,
    ...shadow.sheet,
  },
  stepperRow: { flexDirection: "row", gap: space.s },
  stepChip: {
    width: 48,
    height: 48,
    borderRadius: radius.chip,
    borderWidth: 1.5,
    borderColor: color.line,
    alignItems: "center",
    justifyContent: "center",
  },
  stepChipActive: { backgroundColor: color.teal, borderColor: color.teal },
  stepText: { fontFamily: font.display, fontSize: 20, color: color.ink },
  nudge: { fontFamily: font.body, fontSize: 13, color: color.inkSoft },
});
