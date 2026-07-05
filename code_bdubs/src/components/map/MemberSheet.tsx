// Member peek sheet (TASK-022, design.md § sheet-member): who's this pin,
// point me there, view profile. Bottom-anchored, one-handed.
import { Modal, Pressable, StyleSheet, Text, View } from "react-native";
import { useRouter } from "expo-router";
import { strings } from "../../lib/strings";
import { color, font, radius, shadow, space, text } from "../../theme";
import { PrimaryButton, GhostButton } from "../ui/Button";
import type { Pin } from "../../hooks/useLakePins";

const INTENT_BADGE: Record<string, string> = {
  looking_for_crew: strings.status.intentCrew,
  looking_for_ride: strings.status.intentRide,
  sober_captain: `${strings.status.intentSober} 🫡`,
};

type Props = {
  pin: Pin | null;
  onClose: () => void;
  onPointMeThere: (pin: Pin) => void;
  /** present when this pin's spot has fresh stories — opens the reel */
  onSeeScene?: (pin: Pin) => void;
};

export function MemberSheet({ pin, onClose, onPointMeThere, onSeeScene }: Props) {
  const router = useRouter();
  if (!pin) return null;
  const p = pin.profile;
  const classTag = p?.class_year ? `'${String(p.class_year).slice(2)}` : "";

  return (
    <Modal transparent visible animationType="slide" onRequestClose={onClose}>
      <Pressable style={styles.scrim} onPress={onClose} />
      <View style={styles.sheet}>
        <View style={styles.handle} />
        <View style={styles.headerRow}>
          <View style={styles.avatar}>
            <Text style={styles.avatarInitial}>{p?.display_name?.[0]?.toUpperCase() ?? "?"}</Text>
          </View>
          <View style={{ flex: 1 }}>
            <Text style={text.heading}>{p?.display_name ?? "BDubber"}</Text>
            <Text style={text.caption}>
              {p?.school_name} {classTag} · ★ {p?.rep_count ?? 0} {strings.profile.repLabel}
            </Text>
            {pin.intent !== "none" ? (
              <Text style={styles.intent}>
                {INTENT_BADGE[pin.intent]}
                {pin.intent === "looking_for_crew" && pin.seats_available != null
                  ? ` · ${strings.ride.seatsOpen(pin.seats_available)}`
                  : ""}
              </Text>
            ) : null}
          </View>
        </View>
        <PrimaryButton label={strings.nav.pointMeThere} onPress={() => onPointMeThere(pin)} />
        {onSeeScene ? <GhostButton label="🟢 SEE THE SCENE" onPress={() => onSeeScene(pin)} /> : null}
        <GhostButton
          label="View profile"
          onPress={() => {
            onClose();
            router.push(`/member/${pin.profile_id}`);
          }}
        />
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  scrim: { flex: 1, backgroundColor: color.overlay },
  sheet: {
    backgroundColor: color.bone,
    borderTopLeftRadius: radius.sheet,
    borderTopRightRadius: radius.sheet,
    padding: space.xl,
    gap: space.m,
    ...shadow.sheet,
  },
  handle: {
    alignSelf: "center",
    width: 44,
    height: 5,
    borderRadius: 3,
    backgroundColor: color.line,
    marginBottom: space.s,
  },
  headerRow: { flexDirection: "row", gap: space.m, alignItems: "center" },
  avatar: {
    width: 56,
    height: 56,
    borderRadius: radius.button,
    backgroundColor: color.sand,
    alignItems: "center",
    justifyContent: "center",
  },
  avatarInitial: { fontFamily: font.display, fontSize: 28, color: color.ink },
  intent: { fontFamily: font.bodyMedium, fontSize: 13, color: color.teal, marginTop: 2 },
});
