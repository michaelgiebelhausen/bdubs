// Top Helpers on my lake (TASK-055 / FR-018). Data via leaderboard_for_lake RPC.
import { FlatList, StyleSheet, Text, View } from "react-native";
import { useRouter } from "expo-router";
import { useQuery } from "@tanstack/react-query";
import { Pressable } from "react-native";
import { supabase } from "../../lib/supabase";
import { strings } from "../../lib/strings";
import { color, font, radius, space, text } from "../../theme";
import { useProfile } from "../../hooks/useProfile";
import { useSession } from "../../hooks/useSession";

const COOLER_ICON: Record<string, string> = {
  tow: "🛥️", wrench: "🔧", gas: "⛽", shuttle: "👯", dd: "🫡", scout: "⚠️",
};

export default function Leaderboard() {
  const router = useRouter();
  const { userId } = useSession();
  const { profile } = useProfile();

  const { data: rows = [] } = useQuery({
    queryKey: ["leaderboard", profile?.home_lake_id],
    enabled: !!profile?.home_lake_id,
    queryFn: async () => {
      const { data, error } = await supabase.rpc("leaderboard_for_lake", {
        p_lake: profile!.home_lake_id!,
      });
      if (error) throw error;
      return data ?? [];
    },
  });

  return (
    <View style={styles.screen}>
      <Text style={[text.title, styles.title]}>{strings.leaderboard.title}</Text>
      <Text style={[text.caption, styles.subtitle]}>{strings.leaderboard.subtitle}</Text>
      <FlatList
        data={rows}
        keyExtractor={(r) => r.profile_id}
        contentContainerStyle={styles.list}
        ListEmptyComponent={<Text style={[text.body, styles.empty]}>{"Nobody's earned a beer yet. Be first."}</Text>}
        renderItem={({ item, index }) => (
          <Pressable
            onPress={() => router.push(`/member/${item.profile_id}`)}
            style={[styles.row, item.profile_id === userId && styles.ownRow]}
          >
            <Text style={styles.rank}>{index + 1}</Text>
            <View style={styles.nameCol}>
              <Text style={text.label} numberOfLines={1}>
                {item.display_name ?? "BDubber"}
              </Text>
              <Text style={text.caption}>
                {item.school_name} {item.class_year ? `'${String(item.class_year).slice(2)}` : ""}
              </Text>
            </View>
            <Text style={styles.coolerIcon}>{item.top_cooler ? COOLER_ICON[item.top_cooler] : ""}</Text>
            <Text style={styles.beers}>🍺 {item.total_beers}</Text>
          </Pressable>
        )}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: color.bone, paddingTop: space.huge },
  title: { paddingHorizontal: space.l },
  subtitle: { paddingHorizontal: space.l, marginBottom: space.m },
  list: { padding: space.l, gap: space.s },
  empty: { textAlign: "center", marginTop: space.xxl, color: color.inkSoft },
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: space.m,
    borderRadius: radius.card,
    borderWidth: 1,
    borderColor: color.line,
    padding: space.m,
    minHeight: 56,
  },
  ownRow: { borderColor: color.teal, borderWidth: 2 },
  rank: { fontFamily: font.displayItalic, fontSize: 24, color: color.ink, width: 36, textAlign: "center" },
  nameCol: { flex: 1 },
  coolerIcon: { fontSize: 18 },
  beers: { fontFamily: font.mono, fontSize: 16, color: color.ink },
});
