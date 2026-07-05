// Photo pipeline: pick → resize ≤1600px (~300KB) → re-encode (strips EXIF/GPS) → upload.
// Keys are '{profile_id}/{uuid}.jpg' to match the storage RLS policies.
import * as ImagePicker from "expo-image-picker";
import * as ImageManipulator from "expo-image-manipulator";
import { supabase } from "./supabase";

export const MAX_PHOTOS = 8;
const MAX_EDGE = 1600;

export async function pickImage(useCamera = false): Promise<string | null> {
  const opts: ImagePicker.ImagePickerOptions = {
    mediaTypes: ["images"],
    quality: 0.9,
    allowsEditing: false,
  };
  const result = useCamera
    ? await ImagePicker.launchCameraAsync(opts)
    : await ImagePicker.launchImageLibraryAsync(opts);
  if (result.canceled || !result.assets?.[0]) return null;
  return result.assets[0].uri;
}

/** Resize + re-encode. Re-encoding via ImageManipulator drops EXIF (incl. GPS) by default. */
export async function processPhoto(uri: string): Promise<string> {
  const manipulated = await ImageManipulator.manipulateAsync(
    uri,
    [{ resize: { width: MAX_EDGE } }],
    { compress: 0.75, format: ImageManipulator.SaveFormat.JPEG },
  );
  return manipulated.uri;
}

export async function uploadToBucket(bucket: "profile-photos" | "spot-stories", ownerId: string, localUri: string): Promise<string> {
  const path = `${ownerId}/${crypto.randomUUID()}.jpg`;
  const response = await fetch(localUri);
  const body = await response.arrayBuffer();
  const { error } = await supabase.storage.from(bucket).upload(path, body, {
    contentType: "image/jpeg",
    upsert: false,
  });
  if (error) throw error;
  return path;
}

export async function addProfilePhoto(profileId: string, localUri: string, isBoat: boolean, sortOrder: number): Promise<void> {
  const processed = await processPhoto(localUri);
  const storagePath = await uploadToBucket("profile-photos", profileId, processed);
  const { error } = await supabase.from("profile_photos").insert({
    profile_id: profileId,
    storage_path: storagePath,
    is_boat: isBoat,
    sort_order: sortOrder,
  });
  if (error) throw error;
}

// Signed URLs are cheap but chatty — memoize for the session (1h expiry matches PRD).
const urlCache = new Map<string, { url: string; expires: number }>();

export async function signedUrl(bucket: "profile-photos" | "spot-stories", path: string): Promise<string | null> {
  const key = `${bucket}:${path}`;
  const hit = urlCache.get(key);
  if (hit && hit.expires > Date.now()) return hit.url;
  const { data, error } = await supabase.storage.from(bucket).createSignedUrl(path, 3600);
  if (error || !data) return null;
  urlCache.set(key, { url: data.signedUrl, expires: Date.now() + 3300_000 });
  return data.signedUrl;
}
