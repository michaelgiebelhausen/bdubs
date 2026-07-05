// Point-me-there overlay (TASK-023, FR-006): live arrow + instrument line +
// the verbatim disclaimer. Arrival is one of the two sanctioned celebrations.
import { useEffect, useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import Ionicons from "@expo/vector-icons/Ionicons";
import { bearingDegrees, hasArrived, navDataLine, type LatLng } from "../../lib/geo";
import { headingWatcher } from "../../lib/location";
import { strings } from "../../lib/strings";
import { color, font, radius, shadow, space, text } from "../../theme";

type Props = {
  from: LatLng | null;
  to: LatLng;
  label: string;
  onClose: () => void;
};

export function NavCard({ from, to, label, onClose }: Props) {
  const [heading, setHeading] = useState(0);

  useEffect(() => {
    let stop: (() => void) | undefined;
    headingWatcher(setHeading).then((s) => (stop = s));
    return () => stop?.();
  }, []);

  const arrived = from ? hasArrived(from, to) : false;
  const bearing = from ? bearingDegrees(from, to) : 0;
  // Arrow points at the target relative to the phone's heading.
  const arrowRotation = ((bearing - heading) % 360 + 360) % 360;

  return (
    <View style={styles.card}>
      <View style={styles.topRow}>
        <Text style={styles.destination} numberOfLines={1}>
          {arrived ? strings.nav.arrived : label.toUpperCase()}
        </Text>
        <Pressable onPress={onClose} hitSlop={12} accessibilityLabel="Close navigation">
          <Ionicons name="close" size={24} color={color.ink} />
        </Pressable>
      </View>
      {!arrived ? (
        <>
          <View style={styles.arrowWrap}>
            <Ionicons
              name="navigate"
              size={96}
              color={color.teal}
              style={{ transform: [{ rotate: `${arrowRotation - 45}deg` }] }}
            />
          </View>
          <Text style={styles.data}>{from ? navDataLine(from, to) : strings.nav.signalLost}</Text>
        </>
      ) : null}
      <Text style={styles.disclaimer}>{strings.nav.disclaimer}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    position: "absolute",
    left: space.l,
    right: space.l,
    bottom: 96,
    backgroundColor: color.bone,
    borderRadius: radius.card,
    padding: space.l,
    gap: space.s,
    alignItems: "center",
    ...shadow.sheet,
  },
  topRow: { flexDirection: "row", alignItems: "center", width: "100%", gap: space.m },
  destination: { fontFamily: font.display, fontSize: 24, color: color.ink, flex: 1 },
  arrowWrap: { padding: space.s },
  data: { ...text.data, fontSize: 18 },
  disclaimer: { ...text.caption, color: color.inkFaint, textAlign: "center" },
});
