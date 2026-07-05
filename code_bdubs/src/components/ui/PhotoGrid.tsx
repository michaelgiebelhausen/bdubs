// Profile photo gallery: add (≤8), boat-tag, delete (TASK-002/US-002).
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { Alert, Image, Pressable, StyleSheet, Text, View } from "react-native";
import { addProfilePhoto, MAX_PHOTOS, pickImage, signedUrl } from "../../lib/photos";
import { supabase } from "../../lib/supabase";
import { strings } from "../../lib/strings";
import { color, font, radius, space, text } from "../../theme";
import type { ProfilePhoto } from "../../types/database";

type PhotoWithUrl = ProfilePhoto & { url: string | null };

export function usePhotos(profileId: string) {
  return useQuery({
    queryKey: ["photos", profileId],
    queryFn: async (): Promise<PhotoWithUrl[]> => {
      const { data, error } = await supabase
        .from("profile_photos")
        .select("*")
        .eq("profile_id", profileId)
        .order("sort_order");
      if (error) throw error;
      return Promise.all(
        (data ?? []).map(async (p) => ({ ...p, url: await signedUrl("profile-photos", p.storage_path) })),
      );
    },
  });
}

export function PhotoGrid({ profileId, editable }: { profileId: string; editable?: boolean }) {
  const { data: photos = [], refetch } = usePhotos(profileId);
  const qc = useQueryClient();
  const [busy, setBusy] = useState(false);

  async function add() {
    if (photos.length >= MAX_PHOTOS || busy) return;
    const uri = await pickImage();
    if (!uri) return;
    setBusy(true);
    try {
      await addProfilePhoto(profileId, uri, false, photos.length);
      await qc.invalidateQueries({ queryKey: ["photos", profileId] });
    } catch {
      Alert.alert(strings.common.genericError, strings.common.offlineQueued);
    } finally {
      setBusy(false);
    }
  }

  async function toggleBoat(photo: PhotoWithUrl) {
    if (!editable) return;
    await supabase.from("profile_photos").update({ is_boat: !photo.is_boat }).eq("id", photo.id);
    refetch();
  }

  async function remove(photo: PhotoWithUrl) {
    if (!editable) return;
    Alert.alert("Remove photo?", "", [
      { text: strings.common.cancel, style: "cancel" },
      {
        text: "Remove",
        style: "destructive",
        onPress: async () => {
          await supabase.from("profile_photos").delete().eq("id", photo.id);
          await supabase.storage.from("profile-photos").remove([photo.storage_path]);
          refetch();
        },
      },
    ]);
  }

  return (
    <View style={styles.grid}>
      {photos.map((p) => (
        <Pressable key={p.id} onPress={() => toggleBoat(p)} onLongPress={() => remove(p)} style={styles.tile}>
          {p.url ? <Image source={{ uri: p.url }} style={styles.img} /> : <View style={[styles.img, styles.placeholder]} />}
          {p.is_boat ? (
            <View style={styles.boatBadge}>
              <Text style={styles.boatText}>{strings.onboarding.boatTag}</Text>
            </View>
          ) : null}
        </Pressable>
      ))}
      {editable && photos.length < MAX_PHOTOS ? (
        <Pressable onPress={add} style={[styles.tile, styles.addTile]} accessibilityRole="button" accessibilityLabel="Add photo">
          <Text style={styles.addPlus}>{busy ? "…" : "+"}</Text>
        </Pressable>
      ) : null}
      {editable ? <Text style={[text.caption, styles.hint]}>Tap a photo to tag the boat. Hold to remove.</Text> : null}
    </View>
  );
}

const TILE = 104;

const styles = StyleSheet.create({
  grid: { flexDirection: "row", flexWrap: "wrap", gap: space.s },
  tile: { width: TILE, height: TILE, borderRadius: radius.card, overflow: "hidden" },
  img: { width: "100%", height: "100%" },
  placeholder: { backgroundColor: color.sand },
  addTile: {
    borderWidth: 1.5,
    borderStyle: "dashed",
    borderColor: color.inkFaint,
    alignItems: "center",
    justifyContent: "center",
  },
  addPlus: { fontFamily: font.display, fontSize: 36, color: color.inkSoft },
  boatBadge: {
    position: "absolute",
    bottom: 4,
    left: 4,
    backgroundColor: color.teal,
    borderRadius: radius.chip,
    paddingHorizontal: space.s,
    paddingVertical: 2,
  },
  boatText: { fontFamily: font.bodySemi, fontSize: 11, color: color.bone },
  hint: { width: "100%", marginTop: space.xs },
});
