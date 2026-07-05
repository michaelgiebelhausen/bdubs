// The hard line (FR-011): always-present, never inside the points loop.
// Small, unmissable, bottom-left on the map and every help screen.
import { Linking, Pressable, StyleSheet, Text } from "react-native";
import { strings } from "../../lib/strings";
import { color, font, radius, shadow, space } from "../../theme";

export function Pill911({ emphasized }: { emphasized?: boolean }) {
  return (
    <Pressable
      style={[styles.pill, emphasized && styles.emphasized]}
      onPress={() => Linking.openURL("tel:911")}
      accessibilityRole="button"
      accessibilityLabel="Real emergency? Call 911"
    >
      <Text style={[styles.text, emphasized && styles.textEmphasized]}>{strings.help.emergency}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  pill: {
    position: "absolute",
    left: space.l,
    bottom: space.xl,
    backgroundColor: color.bone,
    borderWidth: 1.5,
    borderColor: color.danger,
    borderRadius: radius.chip,
    paddingHorizontal: space.m,
    paddingVertical: space.s,
    ...shadow.card,
  },
  emphasized: { backgroundColor: color.danger },
  text: { fontFamily: font.bodySemi, fontSize: 13, color: color.danger },
  textEmphasized: { color: color.bone },
});
