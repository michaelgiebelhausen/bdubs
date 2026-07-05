// Button primitives per docs/design.md § Components (button-primary / button-ghost).
import { ActivityIndicator, Pressable, StyleSheet, Text } from "react-native";
import { color, font, radius, touch } from "../../theme";

type Props = {
  label: string;
  onPress: () => void;
  disabled?: boolean;
  loading?: boolean;
  /** rescue-orange variant — Need Help surfaces ONLY (orange is sacred) */
  rescue?: boolean;
};

export function PrimaryButton({ label, onPress, disabled, loading, rescue }: Props) {
  const bg = rescue ? color.orange : color.teal;
  const bgPressed = rescue ? "#D9481F" : color.tealDeep;
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled || loading}
      accessibilityRole="button"
      accessibilityLabel={label}
      style={({ pressed }) => [
        styles.base,
        { backgroundColor: disabled ? color.disabled : pressed ? bgPressed : bg },
        pressed && { transform: [{ scale: 0.98 }] },
      ]}
    >
      {loading ? (
        <ActivityIndicator color={color.bone} />
      ) : (
        <Text style={styles.label}>{label}</Text>
      )}
    </Pressable>
  );
}

export function GhostButton({ label, onPress, disabled }: Props) {
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={label}
      style={({ pressed }) => [styles.base, styles.ghost, pressed && { opacity: 0.6 }]}
    >
      <Text style={[styles.label, { color: color.ink }]}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: {
    minHeight: touch.primaryButtonHeight,
    borderRadius: radius.button,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 24,
  },
  ghost: { backgroundColor: "transparent", borderWidth: 1.5, borderColor: color.line },
  label: { fontFamily: font.bodySemi, fontSize: 17, color: color.bone },
});
