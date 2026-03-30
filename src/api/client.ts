import { createClient } from "@supabase/supabase-js";
import * as SecureStore from "expo-secure-store";

// ── Supabase Client ───────────────────────────────────────────────────────────
// Used for auth, direct DB reads/writes, and Realtime subscriptions.
const supabaseUrl = process.env["EXPO_PUBLIC_SUPABASE_URL"] ?? "https://placeholder.supabase.co";
const supabaseAnonKey = process.env["EXPO_PUBLIC_SUPABASE_ANON_KEY"] ?? "placeholder-anon-key";

if (!process.env["EXPO_PUBLIC_SUPABASE_URL"] || !process.env["EXPO_PUBLIC_SUPABASE_ANON_KEY"]) {
  console.warn("[Supabase] Missing env vars — remote features disabled. Add keys to .env to enable.");
}

// SecureStore adapter — stores Supabase auth tokens in the device secure enclave
// rather than AsyncStorage (which is unencrypted and world-readable on rooted devices).
const secureStoreAdapter = {
  getItem: (key: string) => SecureStore.getItemAsync(key),
  setItem: (key: string, value: string) => SecureStore.setItemAsync(key, value),
  removeItem: (key: string) => SecureStore.deleteItemAsync(key),
};

export const supabase = createClient(supabaseUrl, supabaseAnonKey, {
  auth: {
    storage: secureStoreAdapter,
    autoRefreshToken: true,
    persistSession: true,
    detectSessionInUrl: false,
  },
});

// Apollo Client removed — @apollo/client v4 is incompatible with Hermes/React Native.
// GraphQL (Phase 2) will be added when the backend is ready.
