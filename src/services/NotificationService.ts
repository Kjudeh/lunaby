/**
 * NotificationService — FCM token registration, notification handler, badge awards,
 * deep-link routing, and daily cap enforcement.
 *
 * Permissions must be requested during parent onboarding (Epic 2).
 * Foreground suppression and notification handler are configured here.
 */
import { AppState } from "react-native";
import * as ExpoNotifications from "expo-notifications";
import { router } from "expo-router";

import { supabase } from "@/lib/supabase";
import { mmkv } from "@/lib/storage";
import { isEnabled as isPrefEnabled } from "@/services/notifications/NotificationPreferencesService";

// ── Foreground suppression ────────────────────────────────────────────────────

/**
 * Returns true when the app is currently in the foreground (active).
 */
export function isAppForeground(): boolean {
  return AppState.currentState === "active";
}

/**
 * Call once on app startup. Suppresses system alert / sound when the app is open.
 */
export function configureNotificationHandler(): void {
  ExpoNotifications.setNotificationHandler({
    handleNotification: async () => {
      const foreground = isAppForeground();
      return {
        shouldShowAlert: !foreground,
        shouldShowBanner: !foreground,
        shouldShowList: true,
        shouldPlaySound: !foreground,
        shouldSetBadge: false,
      };
    },
  });
}

// ── Permission helpers ─────────────────────────────────────────────────────────

const MMKV_PERMISSION_KEY = "notifications_permission";

/**
 * Request notification permissions. Stores result in MMKV.
 * Returns true if granted.
 */
export async function requestPermissions(): Promise<boolean> {
  const existing = mmkv.getString(MMKV_PERMISSION_KEY);
  if (existing === "granted") return true;
  // P-3: Do NOT short-circuit on cached "denied" — the user may have granted
  // permission in System Settings since the last check. Only "granted" is cached
  // as a permanent skip; denied/undetermined always re-checks the live status.

  const { status } = await ExpoNotifications.requestPermissionsAsync();
  if (status === "granted") mmkv.set(MMKV_PERMISSION_KEY, "granted");
  return status === "granted";
}

// ── FCM token registration ────────────────────────────────────────────────────

const MMKV_FCM_TOKEN_KEY = "fcm_token";

/**
 * Obtains the Expo push token and upserts it to Supabase parent_accounts.
 * Also listens for token refresh. Call once on app startup.
 */
export async function registerFCMToken(): Promise<void> {
  const granted = await requestPermissions();
  if (!granted) return;

  let token: string;
  try {
    const tokenData = await ExpoNotifications.getExpoPushTokenAsync();
    token = tokenData.data;
  } catch {
    return; // running in simulator or permissions revoked
  }

  mmkv.set(MMKV_FCM_TOKEN_KEY, token);

  // Upsert to Supabase parent_accounts
  const { data: userData } = await supabase.auth.getUser();
  const parentId = userData?.user?.id;
  if (parentId) {
    supabase
      .from("parent_accounts")
      .update({
        fcm_token: token,
        fcm_token_updated_at: new Date().toISOString(),
      })
      .eq("id", parentId)
      .then()
      .catch(() => {});
  }
}

/**
 * Subscribe to push token refresh events and re-register on change.
 * Returns the subscription so the caller can clean it up on unmount.
 */
export function addTokenRefreshListener(): ExpoNotifications.Subscription {
  // P-7: Callback must be synchronous — async detached via void IIFE so
  // rejections are caught and don't surface as unhandled promise rejections.
  return ExpoNotifications.addPushTokenListener((tokenData) => {
    const token = tokenData.data;
    mmkv.set(MMKV_FCM_TOKEN_KEY, token);

    void supabase.auth.getUser().then(({ data: userData }) => {
      const parentId = userData?.user?.id;
      if (parentId) {
        supabase
          .from("parent_accounts")
          .update({
            fcm_token: token,
            fcm_token_updated_at: new Date().toISOString(),
          })
          .eq("id", parentId)
          .then()
          .catch(() => {});
      }
    }).catch(() => {});
  });
}

// ── Deep-link on notification tap ─────────────────────────────────────────────

export interface BedtimeNotificationData {
  type: "bedtime_30min" | "bedtime_at" | string;
  childId?: string;
  screen?: string;
}

/**
 * Handle a notification tap — route to the appropriate child home screen.
 */
export function handleNotificationResponse(
  response: ExpoNotifications.NotificationResponse,
): void {
  const data = response.notification.request.content.data as BedtimeNotificationData | undefined;
  if (!data) return;

  if (data.type === "bedtime_30min" || data.type === "bedtime_at") {
    const childId = data.childId;
    if (childId) {
      router.push({
        pathname: "/(child)/",
        params: { activeChildId: childId },
      });
    } else {
      router.push("/(child)/");
    }
  }
}

/**
 * Register the notification tap listener. Returns the subscription for cleanup.
 */
export function addNotificationResponseListener(): ExpoNotifications.Subscription {
  return ExpoNotifications.addNotificationResponseReceivedListener(
    handleNotificationResponse,
  );
}

/**
 * Handle cold-start deep-link: check if the app was opened from a notification.
 * Call after the navigation tree is mounted.
 */
export async function handleColdStartNotification(): Promise<void> {
  const response = await ExpoNotifications.getLastNotificationResponseAsync();
  if (response) {
    handleNotificationResponse(response);
  }
}

// ── Daily notification cap ─────────────────────────────────────────────────────

function toLocalDateStr(): string {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

const capKey = (childId: string) => `notif_count_${childId}_${toLocalDateStr()}`;

/** Returns the current daily notification count for a child. */
export function getDailyCount(childId: string): number {
  return mmkv.getNumber(capKey(childId)) ?? 0;
}

/** Returns true when the child has already received 2 notifications today. */
export function isOverDailyCap(childId: string): boolean {
  return getDailyCount(childId) >= 2;
}

/** Increment the daily notification counter for a child. */
export function incrementDailyCount(childId: string): void {
  mmkv.set(capKey(childId), getDailyCount(childId) + 1);
}

// ── Local notification (immediate) ────────────────────────────────────────────

export interface LocalNotificationOptions {
  title: string;
  body?: string;
  channelId?: string;
}

/**
 * Send a local notification immediately. Silently no-ops if permission denied.
 * Does NOT check the daily cap — callers that need the cap must check themselves.
 */
export async function sendLocalNotification(
  options: LocalNotificationOptions,
): Promise<void> {
  const { status } = await ExpoNotifications.getPermissionsAsync();
  if (status !== "granted") return;

  await ExpoNotifications.scheduleNotificationAsync({
    content: {
      title: options.title,
      body: options.body ?? "",
    },
    trigger: null,
  });
}

// ── Badge award notification ───────────────────────────────────────────────────

/**
 * Send a badge award notification to the parent. Checks:
 *   1. notification permission
 *   2. `badge_achievements` preference in Supabase
 *   3. daily cap (2/day/child)
 */
export async function sendBadgeAwardNotification(
  childId: string,
  badgeName: string,
  childName: string,
): Promise<void> {
  const { status } = await ExpoNotifications.getPermissionsAsync();
  if (status !== "granted") return;

  if (isOverDailyCap(childId)) return;

  // Check badge_achievements preference via MMKV (synchronous — no Supabase round-trip)
  const { data: userData } = await supabase.auth.getUser();
  const parentId = userData?.user?.id;
  if (parentId && !isPrefEnabled(parentId, "badge_achievements")) return;

  await ExpoNotifications.scheduleNotificationAsync({
    content: {
      title: "New Badge Earned! 🏆",
      body: `${childName} just earned ${badgeName}!`,
    },
    trigger: null,
  });

  incrementDailyCount(childId);
}
