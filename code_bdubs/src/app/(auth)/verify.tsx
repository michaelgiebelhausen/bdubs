// 6-digit OTP entry (PRD § Auth Flow — codes type better on a sunny dock).
import { useRef, useState } from "react";
import { KeyboardAvoidingView, Platform, Pressable, StyleSheet, Text, TextInput, View } from "react-native";
import { useLocalSearchParams } from "expo-router";
import { supabase } from "../../lib/supabase";
import { strings } from "../../lib/strings";
import { color, font, radius, space, text } from "../../theme";
import { PrimaryButton } from "../../components/ui/Button";

const RESEND_COOLDOWN_MS = 30_000;

export default function Verify() {
  const { email } = useLocalSearchParams<{ email: string }>();
  const [code, setCode] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const lastResend = useRef(0);

  async function verify() {
    if (!email || code.length !== 6) return;
    setBusy(true);
    setError(null);
    const { error: err } = await supabase.auth.verifyOtp({ email, token: code, type: "email" });
    setBusy(false);
    if (err) setError(err.message);
    // On success the root AuthGate redirects to onboarding/tabs automatically.
  }

  async function resend() {
    if (!email || Date.now() - lastResend.current < RESEND_COOLDOWN_MS) return;
    lastResend.current = Date.now();
    await supabase.auth.signInWithOtp({ email });
  }

  return (
    <KeyboardAvoidingView style={styles.screen} behavior={Platform.OS === "ios" ? "padding" : undefined}>
      <Text style={text.title}>{strings.auth.codeHeadline}</Text>
      <Text style={text.caption}>{strings.auth.codeHint}</Text>
      <TextInput
        style={styles.codeInput}
        value={code}
        onChangeText={(v) => setCode(v.replace(/\D/g, "").slice(0, 6))}
        keyboardType="number-pad"
        textContentType="oneTimeCode"
        autoFocus
        maxLength={6}
        accessibilityLabel="6 digit verification code"
      />
      {error ? <Text style={styles.error}>{error}</Text> : null}
      <PrimaryButton label={strings.auth.verify} onPress={verify} loading={busy} disabled={code.length !== 6} />
      <Pressable onPress={resend} hitSlop={12}>
        <Text style={styles.resend}>{strings.auth.resend}</Text>
      </Pressable>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: color.bone, padding: space.l, justifyContent: "center", gap: space.l },
  codeInput: {
    fontFamily: font.mono,
    fontSize: 36,
    letterSpacing: 12,
    textAlign: "center",
    color: color.ink,
    borderRadius: radius.button,
    borderWidth: 1.5,
    borderColor: color.line,
    paddingVertical: space.l,
  },
  error: { ...text.label, color: color.danger },
  resend: { ...text.label, color: color.teal, textAlign: "center", padding: space.m },
});
