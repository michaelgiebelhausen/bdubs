// Squads tab: list mine, create new (TASK-020). Detail/invite lives at /squad/[id].
import { useState } from "react";
import { FlatList, Pressable, StyleSheet, Text, TextInput, View } from "react-native";
import { useRouter } from "expo-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "../../lib/supabase";
import { strings } from "../../lib/strings";
import { color, font, radius, shadow, space, text, touch } from "../../theme";
import { PrimaryButton } from "../../components/ui/Button";
import { useSession } from "../../hooks/useSession";
import type { Squad } from "../../types/database";

type SquadWithCount = Squad & { member_count: number };

export function useMySquads() {
  const { userId } = useSession();
  return useQuery({
    queryKey: ["squads", userId],
    enabled: !!userId,
    queryFn: async (): Promise<SquadWithCount[]> => {
      const { data: memberships, error } = await supabase
        .from("squad_members")
        .select("squad_id")
        .eq("profile_id", userId!);
      if (error) throw error;
      const ids = (memberships ?? []).map((m) => m.squad_id);
      if (ids.length === 0) return [];
      const { data: squads, error: e2 } = await supabase.from("squads").select("*").in("id", ids);
      if (e2) throw e2;
      const { data: counts, error: e3 } = await supabase
        .from("squad_members")
        .select("squad_id")
        .in("squad_id", ids);
      if (e3) throw e3;
      const countMap = new Map<string, number>();
      for (const row of counts ?? []) countMap.set(row.squad_id, (countMap.get(row.squad_id) ?? 0) + 1);
      return (squads ?? []).map((s) => ({ ...s, member_count: countMap.get(s.id) ?? 1 }));
    },
  });
}

export default function Squads() {
  const router = useRouter();
  const qc = useQueryClient();
  const { userId } = useSession();
  const { data: squads = [], isLoading } = useMySquads();
  const [creating, setCreating] = useState(false);
  const [name, setName] = useState("");

  async function create() {
    if (!userId || name.trim().length < 2) return;
    const { data, error } = await supabase
      .from("squads")
      .insert({ name: name.trim(), created_by: userId })
      .select()
      .single();
    if (error || !data) return;
    await supabase.from("squad_members").insert({ squad_id: data.id, profile_id: userId });
    setName("");
    setCreating(false);
    qc.invalidateQueries({ queryKey: ["squads", userId] });
    router.push(`/squad/${data.id}`);
  }

  return (
    <View style={styles.screen}>
      <Text style={[text.title, styles.title]}>SQUADS</Text>
      <FlatList
        data={squads}
        keyExtractor={(s) => s.id}
        contentContainerStyle={styles.list}
        ListEmptyComponent={
          isLoading ? null : <Text style={[text.body, styles.empty]}>{strings.squads.empty}</Text>
        }
        renderItem={({ item }) => (
          <Pressable style={styles.card} onPress={() => router.push(`/squad/${item.id}`)}>
            <Text style={styles.squadName}>{item.name}</Text>
            <Text style={text.data}>{item.member_count}/25</Text>
          </Pressable>
        )}
      />
      {creating ? (
        <View style={styles.createRow}>
          <TextInput
            style={styles.input}
            placeholder={strings.squads.namePlaceholder}
            placeholderTextColor={color.inkFaint}
            value={name}
            onChangeText={setName}
            maxLength={40}
            autoFocus
            onSubmitEditing={create}
          />
          <PrimaryButton label="GO" onPress={create} disabled={name.trim().length < 2} />
        </View>
      ) : (
        <View style={styles.createRow}>
          <PrimaryButton label={strings.squads.create} onPress={() => setCreating(true)} />
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: color.bone, paddingTop: space.huge },
  title: { paddingHorizontal: space.l, marginBottom: space.m },
  list: { padding: space.l, gap: space.m },
  empty: { textAlign: "center", marginTop: space.xxl, color: color.inkSoft },
  card: {
    minHeight: touch.minTarget,
    backgroundColor: color.bone,
    borderRadius: radius.card,
    borderWidth: 1,
    borderColor: color.line,
    padding: space.l,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    ...shadow.card,
  },
  squadName: { fontFamily: font.bodySemi, fontSize: 18, color: color.ink },
  createRow: { padding: space.l, gap: space.m },
  input: {
    minHeight: touch.minTarget,
    borderRadius: radius.button,
    borderWidth: 1.5,
    borderColor: color.line,
    paddingHorizontal: space.l,
    fontFamily: font.body,
    fontSize: 17,
    color: color.ink,
  },
});
