// Captain's incoming ride requests (TASK-041): review the rider, accept/decline.
import { FlatList, Pressable, StyleSheet, Text, View } from "react-native";
import { useRouter } from "expo-router";
import Ionicons from "@expo/vector-icons/Ionicons";
import { useIncomingRideRequests, useRespondRide } from "../../hooks/useRides";
import { color, font, radius, shadow, space, text } from "../../theme";
import { PrimaryButton, GhostButton } from "../../components/ui/Button";

export default function RideRequests() {
  const router = useRouter();
  const { data: requests = [] } = useIncomingRideRequests();
  const respond = useRespondRide();

  return (
    <View style={styles.screen}>
      <View style={styles.header}>
        <Pressable onPress={() => router.back()} hitSlop={12}>
          <Ionicons name="chevron-back" size={28} color={color.ink} />
        </Pressable>
        <Text style={text.title}>CREW REQUESTS</Text>
      </View>
      <FlatList
        data={requests}
        keyExtractor={(r) => r.id}
        contentContainerStyle={styles.list}
        ListEmptyComponent={<Text style={[text.body, styles.empty]}>No requests yet. Fly the flag and wait.</Text>}
        renderItem={({ item }) => {
          const rider = item.rider as unknown as {
            display_name: string | null;
            class_year: number | null;
            school_name: string;
            rep_count: number;
          } | null;
          return (
            <View style={styles.card}>
              <Pressable onPress={() => router.push(`/member/${item.rider_id}`)}>
                <Text style={styles.riderName}>
                  {rider?.display_name ?? "BDubber"}{" "}
                  <Text style={text.caption}>
                    {rider?.school_name} {rider?.class_year ? `'${String(rider.class_year).slice(2)}` : ""} · ★{" "}
                    {rider?.rep_count ?? 0}
                  </Text>
                </Text>
                <Text style={text.label}>
                  {item.group_size === 1 ? "Riding solo" : `Group of ${item.group_size}`}
                </Text>
              </Pressable>
              <View style={styles.actions}>
                <PrimaryButton
                  label="WELCOME ABOARD"
                  onPress={async () => {
                    const result = await respond.mutateAsync({ rideRequestId: item.id, action: "accept" });
                    if (result.tripId) router.push(`/trip/${result.tripId}`);
                  }}
                  loading={respond.isPending}
                />
                <GhostButton
                  label="Not this time"
                  onPress={() => respond.mutate({ rideRequestId: item.id, action: "decline" })}
                />
              </View>
            </View>
          );
        }}
      />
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
    gap: space.m,
    ...shadow.card,
    backgroundColor: color.bone,
  },
  riderName: { fontFamily: font.bodySemi, fontSize: 18, color: color.ink },
  actions: { gap: space.s },
});
