// The composer (TASK-049, FR-019). The copy is verbatim-locked:
// "Earn a beer for posting the scene. Don't get anybody in trouble."
import { useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import { useRouter } from "expo-router";
import { usePostStory } from "../../hooks/useScene";
import { useLiveSession } from "../../hooks/useLiveSession";
import { strings } from "../../lib/strings";
import { color, space, text } from "../../theme";
import { PrimaryButton, GhostButton } from "../../components/ui/Button";

export default function NewStory() {
  const router = useRouter();
  const { live } = useLiveSession();
  const post = usePostStory();
  const [error, setError] = useState<string | null>(null);
  const [earned, setEarned] = useState(false);

  async function go(useCamera: boolean) {
    setError(null);
    try {
      const result = await post.mutateAsync({ useCamera });
      if (!result) return; // picker cancelled
      setEarned(result.beerEarned);
      setTimeout(() => router.back(), result.beerEarned ? 1200 : 400);
    } catch (e) {
      const err = e as Error & { code?: string };
      setError(err.code === "NOT_AT_SPOT" ? strings.story.notAtSpot : err.message);
    }
  }

  return (
    <View style={styles.screen}>
      <Text style={text.title}>POST THE SCENE</Text>
      {/* Norm-setting in nine words — the whole content policy (product-spec §11.1) */}
      <Text style={styles.composerCopy}>{strings.story.composer}</Text>
      {live && live.visibility !== "all_in" ? (
        <Text style={styles.stealthWarning}>{strings.story.stealthWarning}</Text>
      ) : null}
      {error ? <Text style={{ ...text.label, color: color.danger }}>{error}</Text> : null}
      {earned ? <Text style={styles.earned}>{strings.story.beerEarned}</Text> : null}
      <PrimaryButton label="📸 CAMERA" onPress={() => go(true)} loading={post.isPending} />
      <PrimaryButton label="🖼️ CAMERA ROLL" onPress={() => go(false)} loading={post.isPending} />
      <GhostButton label={strings.common.cancel} onPress={() => router.back()} />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: color.bone, justifyContent: "center", padding: space.xl, gap: space.l },
  composerCopy: { ...text.body, fontSize: 18 },
  stealthWarning: { ...text.label, color: color.orange },
  earned: { ...text.heading, color: color.sceneGreen },
});
