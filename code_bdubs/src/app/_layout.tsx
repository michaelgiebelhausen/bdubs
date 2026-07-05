// The root layout: fonts, providers, Sentry, push deep-links, and the AuthGate
// (TASK-008): unauthenticated → signup; incomplete profile → onboarding; else tabs.
import { useEffect } from "react";
import { Stack, useRouter, useSegments } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import * as Notifications from "expo-notifications";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  useFonts,
  Barlow_400Regular,
  Barlow_500Medium,
  Barlow_600SemiBold,
} from "@expo-google-fonts/barlow";
import {
  BarlowCondensed_700Bold,
  BarlowCondensed_700Bold_Italic,
} from "@expo-google-fonts/barlow-condensed";
import { IBMPlexMono_500Medium } from "@expo-google-fonts/ibm-plex-mono";
import { initSentry } from "../lib/sentry";
import { registerPushToken, notificationUrl } from "../lib/push";
import { useSession } from "../hooks/useSession";
import { isOnboardingComplete, useProfile } from "../hooks/useProfile";
import { color } from "../theme";

SplashScreen.preventAutoHideAsync();
initSentry();

const queryClient = new QueryClient({
  defaultOptions: {
    queries: { retry: 2, staleTime: 30_000 },
  },
});

function AuthGate() {
  const { session, loading, userId } = useSession();
  const { profile, isLoading: profileLoading } = useProfile();
  const segments = useSegments();
  const router = useRouter();

  useEffect(() => {
    if (loading || (session && profileLoading)) return;
    const segs = segments as string[];
    const inAuthGroup = segs[0] === "(auth)";
    const onOnboarding = segs[1] === "onboarding";

    if (!session && !inAuthGroup) {
      router.replace("/(auth)/signup");
    } else if (session && !isOnboardingComplete(profile) && !onOnboarding) {
      router.replace("/(auth)/onboarding");
    } else if (session && isOnboardingComplete(profile) && inAuthGroup) {
      router.replace("/(tabs)");
    }
  }, [session, loading, profile, profileLoading, segments, router]);

  useEffect(() => {
    if (userId) registerPushToken(userId);
  }, [userId]);

  // Tapped notifications deep-link into the app (help requests, ride responses).
  useEffect(() => {
    const sub = Notifications.addNotificationResponseReceivedListener((response) => {
      const url = notificationUrl(response);
      if (url) router.push(url as never);
    });
    return () => sub.remove();
  }, [router]);

  return (
    <Stack
      screenOptions={{
        headerShown: false,
        contentStyle: { backgroundColor: color.bone },
      }}
    />
  );
}

export default function RootLayout() {
  const [fontsLoaded] = useFonts({
    Barlow_400Regular,
    Barlow_500Medium,
    Barlow_600SemiBold,
    BarlowCondensed_700Bold,
    BarlowCondensed_700Bold_Italic,
    IBMPlexMono_500Medium,
  });

  useEffect(() => {
    if (fontsLoaded) SplashScreen.hideAsync();
  }, [fontsLoaded]);

  if (!fontsLoaded) return null;

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <QueryClientProvider client={queryClient}>
        <AuthGate />
      </QueryClientProvider>
    </GestureHandlerRootView>
  );
}
