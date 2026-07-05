// The two switches + friends toggle + honest live badge (TASK-019/021, FR-004).
import { Pressable, StyleSheet, Text, View } from "react-native";
import { strings } from "../../lib/strings";
import { color, font, radius, space } from "../../theme";
import type { Intent, LiveSession, Visibility } from "../../types/database";

const VISIBILITIES: { key: Visibility; label: string }[] = [
  { key: "stealth", label: strings.status.stealth },
  { key: "squads", label: strings.status.squads },
  { key: "all_in", label: strings.status.allIn },
];

const INTENTS: { key: Intent; label: string }[] = [
  { key: "none", label: strings.status.intentNone },
  { key: "looking_for_crew", label: strings.status.intentCrew },
  { key: "looking_for_ride", label: strings.status.intentRide },
  { key: "sober_captain", label: `${strings.status.intentSober} 🫡` },
];

type Props = {
  session: LiveSession;
  onChange: (patch: { visibility?: Visibility; intent?: Intent; seats_available?: number | null }) => void;
  friendsOnly: boolean;
  onToggleFriends: () => void;
  delayed: boolean;
};

export function StatusStrip({ session, onChange, friendsOnly, onToggleFriends, delayed }: Props) {
  return (
    <View style={styles.strip}>
      <View style={styles.row}>
        <View style={styles.segmented}>
          {VISIBILITIES.map((v) => (
            <Pressable
              key={v.key}
              onPress={() => onChange({ visibility: v.key })}
              accessibilityRole="button"
              style={[styles.segment, session.visibility === v.key && styles.segmentActive]}
            >
              <Text style={[styles.segmentText, session.visibility === v.key && styles.segmentTextActive]}>
                {v.label}
              </Text>
            </Pressable>
          ))}
        </View>
        <View style={[styles.liveBadge, delayed && styles.delayedBadge]}>
          <Text style={styles.liveText}>{delayed ? strings.map.delayed : strings.map.live}</Text>
        </View>
      </View>
      <View style={styles.row}>
        <View style={styles.intentRow}>
          {INTENTS.map((i) => (
            <Pressable
              key={i.key}
              onPress={() => {
                if (i.key === "looking_for_crew") onChange({ intent: i.key, seats_available: session.seats_available ?? 3 });
                else onChange({ intent: i.key, seats_available: null });
              }}
              accessibilityRole="button"
              style={[styles.chip, session.intent === i.key && styles.chipActive]}
            >
              <Text style={[styles.chipText, session.intent === i.key && styles.segmentTextActive]} numberOfLines={1}>
                {i.label}
                {i.key === "looking_for_crew" && session.intent === i.key
                  ? ` (${session.seats_available ?? 0})`
                  : ""}
              </Text>
            </Pressable>
          ))}
        </View>
        <Pressable
          onPress={onToggleFriends}
          accessibilityRole="switch"
          accessibilityState={{ checked: friendsOnly }}
          style={[styles.chip, friendsOnly && styles.chipActive]}
        >
          <Text style={[styles.chipText, friendsOnly && styles.segmentTextActive]}>{strings.map.friendsOnly}</Text>
        </Pressable>
      </View>
      {session.visibility === "stealth" ? (
        <Text style={styles.stealthNote}>{strings.map.stealthNote}</Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  strip: {
    backgroundColor: "rgba(247,244,236,0.94)", // bone @ 92%+
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: color.line,
    paddingHorizontal: space.m,
    paddingBottom: space.s,
    gap: space.s,
  },
  row: { flexDirection: "row", alignItems: "center", gap: space.s },
  segmented: {
    flexDirection: "row",
    borderRadius: radius.chip,
    borderWidth: 1,
    borderColor: color.line,
    overflow: "hidden",
    flex: 1,
  },
  segment: { flex: 1, minHeight: 36, alignItems: "center", justifyContent: "center" },
  segmentActive: { backgroundColor: color.teal },
  segmentText: { fontFamily: font.bodyMedium, fontSize: 14, color: color.ink },
  segmentTextActive: { color: color.bone },
  intentRow: { flexDirection: "row", gap: space.xs, flex: 1, flexWrap: "wrap" },
  chip: {
    minHeight: 32,
    borderRadius: radius.chip,
    borderWidth: 1,
    borderColor: color.line,
    paddingHorizontal: space.m,
    alignItems: "center",
    justifyContent: "center",
  },
  chipActive: { backgroundColor: color.teal, borderColor: color.teal },
  chipText: { fontFamily: font.bodyMedium, fontSize: 12, color: color.ink },
  liveBadge: {
    borderRadius: radius.chip,
    backgroundColor: color.sceneGreen,
    paddingHorizontal: space.m,
    paddingVertical: 4,
  },
  delayedBadge: { backgroundColor: color.buoyYellow },
  liveText: { fontFamily: font.bodySemi, fontSize: 11, color: color.bone, textTransform: "uppercase" },
  stealthNote: { fontFamily: font.body, fontSize: 12, color: color.inkSoft },
});
