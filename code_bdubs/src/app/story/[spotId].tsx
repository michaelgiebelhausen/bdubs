// The spot story reel (TASK-050): what's happening at the hangout, newest
// first, gone in 24h. Report flag on every photo; share-out via native sheet.
import { useState } from "react";
import { Alert, FlatList, Image, Pressable, Share, StyleSheet, Text, View, useWindowDimensions } from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import Ionicons from "@expo/vector-icons/Ionicons";
import { formatDistanceToNow } from "date-fns";
import { useLakeStories, storiesForSpot } from "../../hooks/useScene";
import { useProfile } from "../../hooks/useProfile";
import { invokeFn } from "../../lib/supabase";
import { strings } from "../../lib/strings";
import { brand } from "../../lib/strings";
import { color, font, radius, space, text } from "../../theme";

export default function SpotReel() {
  const { spotId } = useLocalSearchParams<{ spotId: string }>();
  const router = useRouter();
  const { width } = useWindowDimensions();
  const { profile } = useProfile();
  const { data: stories = [] } = useLakeStories(profile?.home_lake_id ?? null);
  const [reported, setReported] = useState<Set<string>>(new Set());

  const reel = spotId ? storiesForSpot(stories, spotId) : [];

  async function report(storyId: string) {
    await invokeFn("report-content", { targetType: "story", targetId: storyId }).catch(() => null);
    setReported((prev) => new Set(prev).add(storyId));
  }

  async function shareOut(url: string | null) {
    if (!url) return;
    // Watermark compositing is the P2 fast-follow (FR-020); share carries the
    // brand in the message text until then.
    await Share.share({ message: `The scene right now, via ${brand.appNameFull} 🍺`, url });
  }

  return (
    <View style={styles.screen}>
      <View style={styles.header}>
        <Pressable onPress={() => router.back()} hitSlop={12}>
          <Ionicons name="chevron-down" size={30} color={color.bone} />
        </Pressable>
        <Text style={styles.headerTitle}>THE SCENE</Text>
      </View>
      <FlatList
        data={reel}
        keyExtractor={(s) => s.id}
        pagingEnabled
        horizontal
        showsHorizontalScrollIndicator={false}
        ListEmptyComponent={
          <View style={[styles.empty, { width }]}>
            <Text style={styles.emptyText}>{strings.story.emptyReel}</Text>
          </View>
        }
        renderItem={({ item }) => (
          <View style={{ width }}>
            {item.url ? (
              <Image source={{ uri: item.url }} style={styles.photo} resizeMode="cover" />
            ) : (
              <View style={[styles.photo, { backgroundColor: color.ink }]} />
            )}
            <View style={styles.meta}>
              <Text style={styles.poster}>
                {item.poster?.display_name ?? "BDubber"}
                {item.poster?.class_year ? ` '${String(item.poster.class_year).slice(2)}` : ""}
                {"  ·  "}
                {formatDistanceToNow(new Date(item.created_at), { addSuffix: true })}
              </Text>
              <View style={styles.actions}>
                <Pressable onPress={() => shareOut(item.url)} hitSlop={10} accessibilityLabel="Share">
                  <Ionicons name="share-outline" size={24} color={color.bone} />
                </Pressable>
                <Pressable
                  onPress={() =>
                    Alert.alert("Report this photo?", "", [
                      { text: strings.common.cancel, style: "cancel" },
                      { text: strings.profile.report, style: "destructive", onPress: () => report(item.id) },
                    ])
                  }
                  hitSlop={10}
                  accessibilityLabel="Report"
                >
                  <Ionicons
                    name={reported.has(item.id) ? "flag" : "flag-outline"}
                    size={22}
                    color={reported.has(item.id) ? color.buoyYellow : color.bone}
                  />
                </Pressable>
              </View>
            </View>
          </View>
        )}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: color.ink },
  header: {
    position: "absolute",
    top: 56,
    left: space.l,
    right: space.l,
    zIndex: 2,
    flexDirection: "row",
    alignItems: "center",
    gap: space.m,
  },
  headerTitle: { fontFamily: font.displayItalic, fontSize: 24, color: color.bone },
  photo: { width: "100%", height: "100%" },
  empty: { alignItems: "center", justifyContent: "center", flex: 1 },
  emptyText: { ...text.heading, color: color.bone },
  meta: {
    position: "absolute",
    bottom: space.xxl,
    left: space.l,
    right: space.l,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    backgroundColor: "rgba(14,42,58,0.55)",
    borderRadius: radius.card,
    padding: space.m,
  },
  poster: { fontFamily: font.bodyMedium, fontSize: 14, color: color.bone, flex: 1 },
  actions: { flexDirection: "row", gap: space.l },
});
