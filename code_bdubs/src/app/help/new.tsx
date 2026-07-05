// Need Help — three taps or fewer, panic-proof (TASK-029, FR-007).
// Giant targets, orange selected states, 911 pill on every step.
import { useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useCreateHelpRequest } from "../../hooks/useHelpRequests";
import { useLiveSession } from "../../hooks/useLiveSession";
import { strings } from "../../lib/strings";
import { color, font, radius, shadow, space, text } from "../../theme";
import { PrimaryButton } from "../../components/ui/Button";
import { Pill911 } from "../../components/ui/Pill911";
import type { HelpType } from "../../types/database";

const TYPES: { key: HelpType; icon: string }[] = [
  { key: "tow", icon: "🛥️" },
  { key: "gas", icon: "⛽" },
  { key: "mechanical", icon: "🔧" },
  { key: "crew_pickup", icon: "👯" },
  { key: "sober_driver", icon: "🫡" },
  { key: "other", icon: "🙋" },
];

export default function NewHelpRequest() {
  const router = useRouter();
  const { tripId } = useLocalSearchParams<{ tripId?: string }>();
  const { live } = useLiveSession();
  const create = useCreateHelpRequest();
  const [type, setType] = useState<HelpType | null>(null);
  const [note, setNote] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [queued, setQueued] = useState(false);

  async function submit() {
    if (!type) return;
    setError(null);
    try {
      const result = await create.mutateAsync({ type, note: note.trim() || undefined, tripId });
      if ("queued" in result && result.queued) {
        setQueued(true); // offline: queued for auto-send (TASK-059)
        return;
      }
      router.replace(`/help/${result.requestId}`);
    } catch (e) {
      setError((e as Error).message);
    }
  }

  const showStealthNote = live && live.visibility !== "all_in";

  return (
    <View style={styles.screen}>
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <Text style={text.title}>{strings.help.needHelp}</Text>

        <View style={styles.grid}>
          {TYPES.map((t) => (
            <Pressable
              key={t.key}
              onPress={() => setType(t.key)}
              accessibilityRole="button"
              accessibilityLabel={strings.help.types[t.key]}
              style={[styles.typeCard, type === t.key && styles.typeCardActive]}
            >
              <Text style={styles.typeIcon}>{t.icon}</Text>
              <Text style={[styles.typeLabel, type === t.key && { color: color.bone }]}>
                {strings.help.types[t.key]}
              </Text>
            </Pressable>
          ))}
        </View>

        <TextInput
          style={styles.note}
          placeholder={strings.help.notePlaceholder}
          placeholderTextColor={color.inkFaint}
          value={note}
          onChangeText={setNote}
          maxLength={200}
          multiline
        />

        {showStealthNote ? <Text style={styles.stealth}>{strings.help.stealthOverride}</Text> : null}
        {error ? <Text style={{ ...text.label, color: color.danger }}>{error}</Text> : null}
        {queued ? <Text style={{ ...text.label, color: color.teal }}>{strings.common.offlineQueued}</Text> : null}

        <PrimaryButton
          label={create.isPending ? strings.help.sending : strings.help.confirm}
          onPress={submit}
          disabled={!type}
          loading={create.isPending}
          rescue
        />
      </ScrollView>
      <Pill911 emphasized={queued} />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: color.bone },
  content: { padding: space.l, paddingTop: space.huge, gap: space.l, paddingBottom: 120 },
  grid: { flexDirection: "row", flexWrap: "wrap", gap: space.m },
  typeCard: {
    width: "47%",
    minHeight: 96,
    borderRadius: radius.card,
    borderWidth: 1.5,
    borderColor: color.line,
    alignItems: "center",
    justifyContent: "center",
    gap: space.xs,
    ...shadow.card,
    backgroundColor: color.bone,
  },
  typeCardActive: { backgroundColor: color.orange, borderColor: color.orange },
  typeIcon: { fontSize: 30 },
  typeLabel: { fontFamily: font.display, fontSize: 20, color: color.ink, textTransform: "uppercase" },
  note: {
    minHeight: 72,
    borderRadius: radius.button,
    borderWidth: 1.5,
    borderColor: color.line,
    padding: space.l,
    fontFamily: font.body,
    fontSize: 16,
    color: color.ink,
    textAlignVertical: "top",
  },
  stealth: { fontFamily: font.bodyMedium, fontSize: 13, color: color.orange },
});
