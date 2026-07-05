// Expo push registration (TASK-027). Tokens refresh on every cold start; stale
// tokens are nulled server-side on DeviceNotRegistered receipts.
import * as Notifications from "expo-notifications";
import Constants from "expo-constants";
import { Platform } from "react-native";
import { supabase } from "./supabase";

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});

export async function registerPushToken(profileId: string): Promise<void> {
  try {
    if (Platform.OS === "web") return;
    const { status: existing } = await Notifications.getPermissionsAsync();
    let status = existing;
    if (existing !== "granted") {
      const req = await Notifications.requestPermissionsAsync();
      status = req.status;
    }
    if (status !== "granted") return;

    const projectId =
      Constants.expoConfig?.extra?.eas?.projectId ?? Constants.easConfig?.projectId;
    const token = (await Notifications.getExpoPushTokenAsync(projectId ? { projectId } : undefined)).data;
    await supabase.from("profiles").update({ expo_push_token: token }).eq("id", profileId);
  } catch (e) {
    // Simulators and denied permissions land here — non-fatal by design.
    console.warn("[bdubs] push registration skipped:", (e as Error).message);
  }
}

/** Deep-link target for a tapped notification: { url: '/help/{id}' } in the payload. */
export function notificationUrl(response: Notifications.NotificationResponse): string | null {
  const url = response.notification.request.content.data?.url;
  return typeof url === "string" ? url : null;
}
