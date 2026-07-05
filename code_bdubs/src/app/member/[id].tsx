// Another member's profile (TASK-022): gallery, coolers, rep, mutual squads,
// report/block. This is the screen Maddie checks before boarding (FR-015).
import { Alert, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useQuery } from "@tanstack/react-query";
import Ionicons from "@expo/vector-icons/Ionicons";
import { supabase, invokeFn } from "../../lib/supabase";
import { strings } from "../../lib/strings";
import { color, space, text } from "../../theme";
import { GhostButton } from "../../components/ui/Button";
import { PhotoGrid } from "../../components/ui/PhotoGrid";
import { CoolerShelf } from "../../components/ui/CoolerShelf";
import { useProfile } from "../../hooks/useProfile";
import { useSession } from "../../hooks/useSession";

export default function MemberProfile() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const { userId } = useSession();
  const { profile } = useProfile(id);

  const { data: mutuals = 0 } = useQuery({
    queryKey: ["mutuals", id],
    enabled: !!id && id !== userId,
    queryFn: async () => {
      const { data, error } = await supabase.rpc("mutual_squad_count", { p_other: id! });
      if (error) throw error;
      return data ?? 0;
    },
  });

  async function report() {
    if (!id) return;
    await invokeFn("report-content", { targetType: "profile", targetId: id }).catch(() => null);
    Alert.alert("Reported. We'll take a look.");
  }

  async function block() {
    if (!id || !userId) return;
    Alert.alert(strings.profile.block, strings.profile.blockConfirm, [
      { text: strings.common.cancel, style: "cancel" },
      {
        text: strings.profile.block,
        style: "destructive",
        onPress: async () => {
          await supabase.from("blocks").insert({ blocker_id: userId, blocked_id: id });
          router.back();
        },
      },
    ]);
  }

  if (!profile || !id) return <View style={styles.screen} />;

  return (
    <ScrollView style={styles.screen} contentContainerStyle={styles.content}>
      <View style={styles.header}>
        <Pressable onPress={() => router.back()} hitSlop={12}>
          <Ionicons name="chevron-back" size={28} color={color.ink} />
        </Pressable>
        <Text style={[text.title, { flex: 1 }]} numberOfLines={1}>
          {profile.display_name?.toUpperCase() ?? "BDUBBER"}
        </Text>
      </View>
      <Text style={text.caption}>
        {profile.school_name} {profile.class_year ? `'${String(profile.class_year).slice(2)}` : ""} · ★{" "}
        {profile.rep_count} {strings.profile.repLabel}
        {id !== userId ? ` · ${strings.profile.squadsInCommon(mutuals)}` : ""}
      </Text>
      {profile.bio ? <Text style={text.body}>{profile.bio}</Text> : null}
      {profile.boat_name ? (
        <Text style={text.label}>
          ⚓ {profile.boat_name}
          {profile.boat_desc ? ` — ${profile.boat_desc}` : ""}
        </Text>
      ) : null}
      <PhotoGrid profileId={id} />
      <CoolerShelf profileId={id} />
      {id !== userId ? (
        <View style={styles.actions}>
          <GhostButton label={strings.profile.report} onPress={report} />
          <GhostButton label={strings.profile.block} onPress={block} />
        </View>
      ) : null}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: color.bone },
  content: { padding: space.l, paddingTop: space.huge, gap: space.l },
  header: { flexDirection: "row", alignItems: "center", gap: space.s },
  actions: { gap: space.m, marginBottom: space.huge },
});
