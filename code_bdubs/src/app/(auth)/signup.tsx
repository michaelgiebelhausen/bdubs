// The velvet rope (FR-001, US-001). Client regex is UX; validate-signup is the law.
import { useState } from "react";
import { KeyboardAvoidingView, Platform, StyleSheet, Text, TextInput, View } from "react-native";
import { useRouter } from "expo-router";
import { supabase, invokeFn } from "../../lib/supabase";
import { brand, strings } from "../../lib/strings";
import { color, font, radius, space, text, touch } from "../../theme";
import { PrimaryButton } from "../../components/ui/Button";

const EDU_RE = /^[^@\s]+@[^@\s]+\.edu$/i;

export default function Signup() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function sendCode() {
    const trimmed = email.trim().toLowerCase();
    setError(null);
    if (!EDU_RE.test(trimmed)) {
      setError(strings.auth.notEdu);
      return;
    }
    setBusy(true);
    try {
      await invokeFn<{ ok: true; school: string }>("validate-signup", { email: trimmed });
      const { error: otpError } = await supabase.auth.signInWithOtp({
        email: trimmed,
        options: { shouldCreateUser: true },
      });
      if (otpError) throw otpError;
      router.push({ pathname: "/(auth)/verify", params: { email: trimmed } });
    } catch (e) {
      const err = e as Error & { code?: string };
      setError(err.code === "NOT_EDU" ? strings.auth.notEdu : err.message || strings.common.genericError);
    } finally {
      setBusy(false);
    }
  }

  return (
    <KeyboardAvoidingView
      style={styles.screen}
      behavior={Platform.OS === "ios" ? "padding" : undefined}
    >
      <View style={styles.hero}>
        <Text style={styles.wordmark}>{brand.appName}</Text>
        <Text style={styles.tagline}>{brand.tagline}</Text>
      </View>
      <View style={styles.form}>
        <Text style={text.title}>{strings.auth.gateHeadline}</Text>
        <TextInput
          style={styles.input}
          placeholder={strings.auth.emailPlaceholder}
          placeholderTextColor={color.inkFaint}
          autoCapitalize="none"
          autoComplete="email"
          keyboardType="email-address"
          value={email}
          onChangeText={setEmail}
          onSubmitEditing={sendCode}
          returnKeyType="go"
          accessibilityLabel="School email address"
        />
        {error ? <Text style={styles.error}>{error}</Text> : null}
        <PrimaryButton label={strings.auth.sendCode} onPress={sendCode} loading={busy} />
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: color.bone, padding: space.l, justifyContent: "center" },
  hero: { alignItems: "center", marginBottom: space.xxl },
  wordmark: {
    fontFamily: font.displayItalic,
    fontSize: 56,
    color: color.teal,
    textTransform: "uppercase",
  },
  tagline: { ...text.caption, marginTop: space.xs },
  form: { gap: space.l },
  input: {
    minHeight: touch.minTarget,
    borderRadius: radius.button,
    borderWidth: 1.5,
    borderColor: color.line,
    backgroundColor: "#FFFFFF00",
    paddingHorizontal: space.l,
    fontFamily: font.body,
    fontSize: 17,
    color: color.ink,
  },
  error: { ...text.label, color: color.danger },
});
