// Squad detail: member grid, invite link + QR, leave (TASK-020).
import { Alert, FlatList, Pressable, Share, StyleSheet, Text, View } from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import QRCode from "react-native-qrcode-svg";
import Ionicons from "@expo/vector-icons/Ionicons";
import { supabase } from "../../lib/supabase";
import { strings } from "../../lib/strings";
import { color, font, radius, space, text } from "../../theme";
import { GhostButton, PrimaryButton } from "../../components/ui/Button";
import { useSession } from "../../hooks/useSession";

type Member = { profile_id: string; display_name: string | null; class_year: number | null };

export default function SquadDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const qc = useQueryClient();
  const { userId } = useSession();

  const { data: squad } = useQuery({
    queryKey: ["squad", id],
    enabled: !!id,
    queryFn: async () => {
      const { data, error } = await supabase.from("squads").select("*").eq("id", id!).single();
      if (error) throw error;
      return data;
    },
  });

  const { data: members = [] } = useQuery({
    queryKey: ["squadMembers", id],
    enabled: !!id,
    queryFn: async (): Promise<Member[]> => {
      const { data, error } = await supabase
        .from("squad_members")
        .select("profile_id, profile:profiles(display_name, class_year)")
        .eq("squad_id", id!);
      if (error) throw error;
      return (data ?? []).map((m) => {
        const prof = m.profile as unknown as { display_name: string | null; class_year: number | null } | null;
        return { profile_id: m.profile_id, display_name: prof?.display_name ?? null, class_year: prof?.class_year ?? null };
      });
    },
  });

  const inviteUrl = squad ? `bdubs://join/${squad.invite_code}` : "";

  async function share() {
    if (!inviteUrl) return;
    await Share.share({ message: `Join my BDubs squad "${squad!.name}": ${inviteUrl}` });
  }

  async function leave() {
    if (!userId || !id) return;
    Alert.alert(strings.squads.leave, "", [
      { text: strings.common.cancel, style: "cancel" },
      {
        text: strings.squads.leave,
        style: "destructive",
        onPress: async () => {
          await supabase.from("squad_members").delete().eq("squad_id", id).eq("profile_id", userId);
          qc.invalidateQueries({ queryKey: ["squads", userId] });
          router.back();
        },
      },
    ]);
  }

  if (!squad) return <View style={styles.screen} />;

  return (
    <View style={styles.screen}>
      <View style={styles.header}>
        <Pressable onPress={() => router.back()} hitSlop={12}>
          <Ionicons name="chevron-back" size={28} color={color.ink} />
        </Pressable>
        <Text style={[text.title, { flex: 1 }]} numberOfLines={1}>
          {squad.name.toUpperCase()}
        </Text>
      </View>
      {members.length >= 25 ? <Text style={[text.caption, styles.cap]}>{strings.squads.nearCap}</Text> : null}
      <FlatList
        data={members}
        keyExtractor={(m) => m.profile_id}
        numColumns={2}
        columnWrapperStyle={{ gap: space.m }}
        contentContainerStyle={styles.list}
        renderItem={({ item }) => (
          <Pressable style={styles.memberCard} onPress={() => router.push(`/member/${item.profile_id}`)}>
            <Text style={text.label} numberOfLines={1}>
              {item.display_name ?? "BDubber"}
            </Text>
            <Text style={text.caption}>{item.class_year ? `'${String(item.class_year).slice(2)}` : ""}</Text>
          </Pressable>
        )}
        ListFooterComponent={
          <View style={styles.inviteBlock}>
            <Text style={text.heading}>{strings.squads.invite}</Text>
            {inviteUrl ? (
              <View style={styles.qrWrap}>
                <QRCode value={inviteUrl} size={160} color={color.ink} backgroundColor={color.bone} />
              </View>
            ) : null}
            <PrimaryButton label="SHARE INVITE" onPress={share} />
            <GhostButton label={strings.squads.leave} onPress={leave} />
          </View>
        }
      />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: color.bone, paddingTop: space.huge },
  header: { flexDirection: "row", alignItems: "center", gap: space.s, paddingHorizontal: space.l },
  cap: { color: color.buoyYellow, paddingHorizontal: space.l },
  list: { padding: space.l, gap: space.m },
  memberCard: {
    flex: 1,
    borderRadius: radius.card,
    borderWidth: 1,
    borderColor: color.line,
    padding: space.l,
    minHeight: 64,
  },
  inviteBlock: { gap: space.m, marginTop: space.xl, alignItems: "stretch" },
  qrWrap: { alignSelf: "center", padding: space.m, backgroundColor: color.bone, borderRadius: radius.card, borderWidth: 1, borderColor: color.line },
});
