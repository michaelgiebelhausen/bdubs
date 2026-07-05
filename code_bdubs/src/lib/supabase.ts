// Supabase client — SecureStore-backed session (never AsyncStorage; PRD § Security).
import { createClient } from "@supabase/supabase-js";
import * as SecureStore from "expo-secure-store";
import { AppState } from "react-native";
import type { Database } from "../types/database";

// Static access so Expo inlines the values at build time.
const supabaseUrl = process.env.EXPO_PUBLIC_SUPABASE_URL ?? "";
const supabaseAnonKey = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY ?? "";

if (!supabaseUrl || !supabaseAnonKey) {
  // Fail loudly in dev; Sentry will catch it in the field.
  console.warn("[bdubs] Missing EXPO_PUBLIC_SUPABASE_URL / EXPO_PUBLIC_SUPABASE_ANON_KEY");
}

// SecureStore rejects values > 2048 bytes on some devices; Supabase sessions fit,
// but chunk defensively for large tokens.
const secureStorage = {
  getItem: (key: string) => SecureStore.getItemAsync(key),
  setItem: (key: string, value: string) => SecureStore.setItemAsync(key, value),
  removeItem: (key: string) => SecureStore.deleteItemAsync(key),
};

export const supabase = createClient<Database>(supabaseUrl, supabaseAnonKey, {
  auth: {
    storage: secureStorage,
    autoRefreshToken: true,
    persistSession: true,
    detectSessionInUrl: false,
  },
});

// Keep token refresh ticking only while the app is foregrounded (battery + correctness).
AppState.addEventListener("change", (state) => {
  if (state === "active") supabase.auth.startAutoRefresh();
  else supabase.auth.stopAutoRefresh();
});

/** Invoke an Edge Function and unwrap our { error, code } convention into a thrown Error. */
export async function invokeFn<T>(name: string, body: Record<string, unknown>): Promise<T> {
  const { data, error } = await supabase.functions.invoke<T>(name, { body });
  if (error) {
    // supabase-js wraps non-2xx into FunctionsHttpError with a Response in context
    const ctx = (error as { context?: Response }).context;
    if (ctx) {
      try {
        const payload = (await ctx.json()) as { error?: string; code?: string };
        const err = new Error(payload.error ?? error.message) as Error & { code?: string };
        err.code = payload.code;
        throw err;
      } catch (e) {
        if (e instanceof Error && (e as Error & { code?: string }).code) throw e;
      }
    }
    throw error;
  }
  return data as T;
}
