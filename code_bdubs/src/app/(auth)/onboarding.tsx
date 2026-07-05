// Onboarding: basics → photos → ToS (TASK-009). Completing this flips the
// AuthGate's isOnboardingComplete() and lands the member on the map.
import { useMemo, useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import { supabase } from "../../lib/supabase";
import { strings } from "../../lib/strings";
import { color, font, radius, space, text, touch } from "../../theme";
import { PrimaryButton, GhostButton } from "../../components/ui/Button";
import { PhotoGrid } from "../../components/ui/PhotoGrid";
import { useSession } from "../../hooks/useSession";
import { useInvalidateProfile } from "../../hooks/useProfile";

const TOS_VERSION = "draft-1"; // LAWYER-REVIEW before public launch (FR-025)
const THIS_YEAR = 2026;
const CLASS_YEARS = [THIS_YEAR, THIS_YEAR + 1, THIS_YEAR + 2, THIS_YEAR + 3, THIS_YEAR + 4];

// Mirror of _shared/schools.ts SCHOOL_MAP — client-side display convenience only.
const SCHOOLS: Record<string, string> = {
  "clemson.edu": "Clemson", "g.clemson.edu": "Clemson", "uga.edu": "Georgia",
  "sc.edu": "South Carolina", "gatech.edu": "Georgia Tech", "auburn.edu": "Auburn",
};

export default function Onboarding() {
  const { session, userId } = useSession();
  const invalidate = useInvalidateProfile();
  const [step, setStep] = useState<0 | 1 | 2>(0);
  const [name, setName] = useState("");
  const [classYear, setClassYear] = useState<number | null>(null);
  const [bio, setBio] = useState("");
  const [boatName, setBoatName] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const school = useMemo(() => {
    const domain = session?.user.email?.split("@")[1]?.toLowerCase() ?? "";
    for (const [d, s] of Object.entries(SCHOOLS)) if (domain === d || domain.endsWith(`.${d}`)) return s;
    return domain;
  }, [session]);

  async function finish() {
    if (!userId) return;
    setBusy(true);
    setError(null);
    const { error: err } = await supabase
      .from("profiles")
      .update({
        display_name: name.trim(),
        class_year: classYear,
        bio: bio.trim() || null,
        boat_name: boatName.trim() || null,
        school_name: school,
        tos_version_accepted: TOS_VERSION,
      })
      .eq("id", userId);
    setBusy(false);
    if (err) {
      setError(err.message);
      return;
    }
    invalidate(userId);
    // AuthGate observes the completed profile and routes to (tabs).
  }

  const basicsValid = name.trim().length >= 2 && classYear !== null;

  return (
    <ScrollView style={styles.screen} contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
      <Text style={text.title}>{strings.onboarding.welcome}</Text>

      {step === 0 && (
        <View style={styles.section}>
          <Text style={text.label}>{strings.onboarding.nameLabel}</Text>
          <TextInput style={styles.input} value={name} onChangeText={setName} maxLength={40} accessibilityLabel="Display name" />
          <Text style={text.label}>{strings.onboarding.classYearLabel}</Text>
          <View style={styles.yearRow}>
            {CLASS_YEARS.map((y) => (
              <Pressable
                key={y}
                onPress={() => setClassYear(y)}
                accessibilityRole="button"
                style={[styles.yearChip, classYear === y && styles.yearChipActive]}
              >
                <Text style={[styles.yearText, classYear === y && { color: color.bone }]}>{`'${String(y).slice(2)}`}</Text>
              </Pressable>
            ))}
          </View>
          <Text style={text.label}>{strings.onboarding.bioLabel}</Text>
          <TextInput style={[styles.input, styles.multiline]} value={bio} onChangeText={setBio} maxLength={280} multiline accessibilityLabel="Bio" />
          <Text style={text.label}>{strings.onboarding.boatLabel}</Text>
          <TextInput style={styles.input} value={boatName} onChangeText={setBoatName} maxLength={60} accessibilityLabel="Boat name" />
          <PrimaryButton label="NEXT" onPress={() => setStep(1)} disabled={!basicsValid} />
        </View>
      )}

      {step === 1 && (
        <View style={styles.section}>
          <Text style={text.heading}>{strings.onboarding.photosHeadline}</Text>
          <Text style={text.caption}>{strings.onboarding.photosHint}</Text>
          {userId ? <PhotoGrid profileId={userId} editable /> : null}
          <PrimaryButton label="NEXT" onPress={() => setStep(2)} />
          <GhostButton label="Back" onPress={() => setStep(0)} />
        </View>
      )}

      {step === 2 && (
        <View style={styles.section}>
          <Text style={text.heading}>{strings.onboarding.tosTitle}</Text>
          <Text style={[text.body, styles.tos]}>{strings.onboarding.tosBody}</Text>
          {error ? <Text style={{ ...text.label, color: color.danger }}>{error}</Text> : null}
          <PrimaryButton label={strings.onboarding.finish} onPress={finish} loading={busy} />
          <GhostButton label="Back" onPress={() => setStep(1)} />
        </View>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: color.bone },
  content: { padding: space.l, paddingTop: space.huge, gap: space.l },
  section: { gap: space.m },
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
  multiline: { minHeight: 88, paddingTop: space.m, textAlignVertical: "top" },
  yearRow: { flexDirection: "row", gap: space.s, flexWrap: "wrap" },
  yearChip: {
    minHeight: touch.minTarget,
    minWidth: touch.minTarget + 8,
    borderRadius: radius.chip,
    borderWidth: 1.5,
    borderColor: color.line,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: space.m,
  },
  yearChipActive: { backgroundColor: color.teal, borderColor: color.teal },
  yearText: { fontFamily: font.display, fontSize: 20, color: color.ink },
  tos: { backgroundColor: color.sand, borderRadius: radius.card, padding: space.l, overflow: "hidden" },
});
