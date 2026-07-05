// Own profile tab: identity + the cooler shelf flex (TASK-011/022/035).
import { ScrollView, StyleSheet, Text, View } from "react-native";
import { useRouter } from "expo-router";
import { strings } from "../../lib/strings";
import { color, space, text } from "../../theme";
import { GhostButton } from "../../components/ui/Button";
import { PhotoGrid } from "../../components/ui/PhotoGrid";
import { CoolerShelf } from "../../components/ui/CoolerShelf";
import { useProfile } from "../../hooks/useProfile";
import { useSession } from "../../hooks/useSession";

export default function OwnProfile() {
  const router = useRouter();
  const { userId } = useSession();
  const { profile } = useProfile();

  if (!profile || !userId) return <View style={styles.screen} />;

  return (
    <ScrollView style={styles.screen} contentContainerStyle={styles.content}>
      <Text style={text.title}>{profile.display_name?.toUpperCase()}</Text>
      <Text style={text.caption}>
        {profile.school_name} {profile.class_year ? `'${String(profile.class_year).slice(2)}` : ""} · ★{" "}
        {profile.rep_count} {strings.profile.repLabel}
      </Text>
      {profile.bio ? <Text style={text.body}>{profile.bio}</Text> : null}
      {profile.boat_name ? (
        <Text style={text.label}>⚓ {profile.boat_name}{profile.boat_desc ? ` — ${profile.boat_desc}` : ""}</Text>
      ) : null}
      <PhotoGrid profileId={userId} editable />
      <CoolerShelf profileId={userId} />
      <View style={styles.actions}>
        <GhostButton label={strings.profile.settings} onPress={() => router.push("/profile/settings")} />
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: color.bone },
  content: { padding: space.l, paddingTop: space.huge, gap: space.l },
  actions: { gap: space.m, marginTop: space.l, marginBottom: space.huge },
});
