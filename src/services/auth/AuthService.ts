import type { Session } from "@supabase/supabase-js";
import * as SecureStore from "expo-secure-store";

import { supabase } from "@/api/client";

const ACCESS_KEY = "lunaby_access_token";
const REFRESH_KEY = "lunaby_refresh_token";

// ── Dev mode ───────────────────────────────────────────────────────────────────
// When EXPO_PUBLIC_SUPABASE_URL is not configured, all auth calls use a local
// mock session so the app can be explored without a backend.
const DEV_SESSION_KEY = "lunaby_dev_session";

function isDevMode(): boolean {
  const url = process.env["EXPO_PUBLIC_SUPABASE_URL"];
  return !url || url === "https://placeholder.supabase.co";
}

function makeMockSession(email: string): Session {
  // Deterministic UUID derived from email (dev only — not cryptographically secure)
  const hash = Array.from(email).reduce((acc, c) => (acc * 31 + c.charCodeAt(0)) >>> 0, 0);
  const uid = `00000000-0000-4000-8000-${String(hash).padStart(12, "0")}`;
  const now = Math.floor(Date.now() / 1000);
  return {
    access_token: "dev-access-token",
    refresh_token: "dev-refresh-token",
    expires_in: 3600,
    expires_at: now + 3600,
    token_type: "bearer",
    user: {
      id: uid,
      aud: "authenticated",
      role: "authenticated",
      email,
      email_confirmed_at: new Date().toISOString(),
      phone: "",
      confirmation_sent_at: undefined,
      confirmed_at: new Date().toISOString(),
      last_sign_in_at: new Date().toISOString(),
      app_metadata: {},
      user_metadata: {},
      identities: [],
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    },
  } as unknown as Session;
}

function storeDevSession(session: Session): void {
  try {
    localStorage.setItem(DEV_SESSION_KEY, JSON.stringify(session));
  } catch {
    // localStorage unavailable (SSR / native)
  }
}

function loadDevSession(): Session | null {
  try {
    const raw = localStorage.getItem(DEV_SESSION_KEY);
    return raw ? (JSON.parse(raw) as Session) : null;
  } catch {
    return null;
  }
}

function clearDevSession(): void {
  try {
    localStorage.removeItem(DEV_SESSION_KEY);
  } catch {
    // ignore
  }
}

// ── Error mapping ─────────────────────────────────────────────────────────────
const AUTH_ERROR_MESSAGES: Record<string, string> = {
  "Invalid login credentials":
    "That email or password doesn't look right. Give it another try.",
  "Email not confirmed":
    "Please check your inbox and verify your email before logging in.",
  "User already registered":
    "An account with this email already exists. Try logging in instead.",
  "Password should be at least 6 characters":
    "Your password needs to be at least 8 characters long.",
};

export function getFriendlyAuthError(message: string): string {
  return (
    AUTH_ERROR_MESSAGES[message] ??
    "Something went wrong. Please try again in a moment."
  );
}

// ── JWT storage (SecureStore only — NEVER AsyncStorage) ───────────────────────
export async function storeJwt(
  accessToken: string,
  refreshToken: string,
): Promise<void> {
  await SecureStore.setItemAsync(ACCESS_KEY, accessToken);
  await SecureStore.setItemAsync(REFRESH_KEY, refreshToken);
}

async function clearJwt(): Promise<void> {
  await SecureStore.deleteItemAsync(ACCESS_KEY);
  await SecureStore.deleteItemAsync(REFRESH_KEY);
}

// ── Auth methods ──────────────────────────────────────────────────────────────
export async function login(email: string, password: string): Promise<Session> {
  if (isDevMode()) {
    const session = makeMockSession(email);
    storeDevSession(session);
    return session;
  }

  const { data, error } = await supabase.auth.signInWithPassword({
    email,
    password,
  });
  if (error) throw new Error(getFriendlyAuthError(error.message));
  if (!data.session) throw new Error(getFriendlyAuthError(""));
  await storeJwt(data.session.access_token, data.session.refresh_token);
  return data.session;
}

export async function register(email: string, password: string): Promise<void> {
  if (isDevMode()) {
    // Dev mode: registration always succeeds, no email verification needed
    const session = makeMockSession(email);
    storeDevSession(session);
    return;
  }

  const { error } = await supabase.auth.signUp({ email, password });
  if (error) throw new Error(getFriendlyAuthError(error.message));
}

export async function restoreSession(): Promise<Session | null> {
  if (isDevMode()) {
    return loadDevSession();
  }

  const accessToken = await SecureStore.getItemAsync(ACCESS_KEY);
  const refreshToken = await SecureStore.getItemAsync(REFRESH_KEY);
  if (!accessToken || !refreshToken) return null;

  const { data, error } = await supabase.auth.setSession({
    access_token: accessToken,
    refresh_token: refreshToken,
  });
  if (error || !data.session) {
    await clearJwt();
    return null;
  }
  return data.session;
}

export async function logout(): Promise<void> {
  if (isDevMode()) {
    clearDevSession();
    return;
  }

  await clearJwt();
  await supabase.auth.signOut();
}

/** True when running without a configured Supabase backend */
export { isDevMode };
