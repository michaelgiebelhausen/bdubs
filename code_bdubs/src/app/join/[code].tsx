// Squad invite deep-link: bdubs://join/{code} → preview + confirm (TASK-020).
import { useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "../../lib/supabase";
import { strings } from "../../lib/strings";
import { color, space, text } from "../../theme";
import { GhostButton, PrimaryButton } from "../../components/ui/Button";
import { useSession } from "../../hooks/useSession";

export default function JoinSquad() {
  const { code } = useLocalSearchParams<{ code: string }>();
  const router = useRouter();
  const qc = useQueryClient();
  const { userId } = useSession();
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const { data: preview } = useQuery({
    queryKey: ["squadPreview", code],
    enabled: !!code,
    queryFn: async () => {
      const { data, error: e } = await supabase.rpc("squad_preview", { p_invite_code: code! });
      if (e) throw e;
      return data?.[0] ?? null;
    },
  });

  async function join() {
    if (!code) return;
    setBusy(true);
    setError(null);
    const { data, error: e } = await supabase.rpc("join_squad", { p_invite_code: code });
    setBusy(false);
    if (e) {
      setError(e.message.includes("SQUAD_FULL") ? strings.squads.nearCap : strings.common.genericError);
      return;
    }
    qc.invalidateQueries({ queryKey: ["squads", userId] });
    qc.invalidateQueries({ queryKey: ["squadmateIds", userId] });
    router.replace(`/squad/${data}`);
  }

  return (
    <View style={styles.screen}>
      {preview ? (
        <>
          <Text style={text.title}>{strings.squads.joinConfirm(preview.name)}</Text>
          <Text style={text.caption}>{preview.member_count}/25 aboard</Text>
          {error ? <Text style={{ ...text.label, color: color.danger }}>{error}</Text> : null}
          <PrimaryButton label={strings.squads.join} onPress={join} loading={busy} />
          <GhostButton label={strings.common.cancel} onPress={() => router.replace("/(tabs)/squads")} />
        </>
      ) : (
        <Text style={text.body}>Looking up that invite…</Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: color.bone,
    justifyContent: "center",
    padding: space.xl,
    gap: space.l,
  },
});
