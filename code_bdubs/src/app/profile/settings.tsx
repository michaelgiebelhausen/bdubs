// Settings (TASK-065): trip watcher default, blocked list, legal, sign out,
// delete account (App Store requirement — full cascade via edge function).
import { Alert, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { useRouter } from "expo-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import Ionicons from "@expo/vector-icons/Ionicons";
import { supabase, invokeFn } from "../../lib/supabase";
import { strings } from "../../lib/strings";
import { color, font, radius, space, text } from "../../theme";
import { useSession } from "../../hooks/useSession";

export default function Settings() {
  const router = useRouter();
  const qc = useQueryClient();
  const { userId } = useSession();

  const { data: blocked = [] } = useQuery({
    queryKey: ["blocked", userId],
    enabled: !!userId,
    queryFn: async () => {
      const { data, error } = await supabase.from("blocks").select("blocked_id").eq("blocker_id", userId!);
      if (error) throw error;
      return data ?? [];
    },
  });

  async function unblock(blockedId: string) {
    if (!userId) return;
    await supabase.from("blocks").delete().eq("blocker_id", userId).eq("blocked_id", blockedId);
    qc.invalidateQueries({ queryKey: ["blocked", userId] });
  }

  async function signOut() {
    await supabase.auth.signOut();
  }

  function deleteAccount() {
    Alert.alert(strings.settings.deleteAccount, strings.settings.deleteConfirm, [
      { text: strings.common.cancel, style: "cancel" },
      {
        text: strings.settings.deleteAccount,
        style: "destructive",
        onPress: async () => {
          try {
            await invokeFn("delete-account", {});
          } finally {
            await supabase.auth.signOut();
          }
        },
      },
    ]);
  }

  return (
    <ScrollView style={styles.screen} contentContainerStyle={styles.content}>
      <View style={styles.header}>
        <Pressable onPress={() => router.back()} hitSlop={12}>
          <Ionicons name="chevron-back" size={28} color={color.ink} />
        </Pressable>
        <Text style={text.title}>SETTINGS</Text>
      </View>

      <Text style={text.heading}>{strings.settings.blocked}</Text>
      {blocked.length === 0 ? (
        <Text style={text.caption}>Nobody. Good vibes only.</Text>
      ) : (
        blocked.map((b) => (
          <View key={b.blocked_id} style={styles.row}>
            <Text style={text.body}>Blocked member</Text>
            <Pressable onPress={() => unblock(b.blocked_id)}>
              <Text style={styles.unblock}>Unblock</Text>
            </Pressable>
          </View>
        ))
      )}

      <Text style={text.heading}>{strings.settings.legal}</Text>
      <Text style={[text.caption, styles.legal]}>{strings.onboarding.tosBody}</Text>

      <View style={styles.dangerZone}>
        <Pressable style={styles.rowButton} onPress={signOut}>
          <Text style={text.label}>{strings.settings.signOut}</Text>
        </Pressable>
        <Pressable style={styles.rowButton} onPress={deleteAccount}>
          <Text style={[text.label, { color: color.danger }]}>{strings.settings.deleteAccount}</Text>
        </Pressable>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: color.bone },
  content: { padding: space.l, paddingTop: space.huge, gap: space.l },
  header: { flexDirection: "row", alignItems: "center", gap: space.s },
  row: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", minHeight: 44 },
  unblock: { fontFamily: font.bodySemi, fontSize: 15, color: color.teal },
  legal: { backgroundColor: color.sand, borderRadius: radius.card, padding: space.l, overflow: "hidden" },
  dangerZone: { marginTop: space.xl, gap: space.s },
  rowButton: { minHeight: 52, justifyContent: "center" },
});
