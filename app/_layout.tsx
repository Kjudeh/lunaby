import "@/polyfills/testGlobals"; // must be first — stubs Jest globals before route modules load
import { Stack } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import { useEffect, useRef } from "react";
import { AppState, type AppStateStatus } from "react-native";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { SafeAreaProvider } from "react-native-safe-area-context";

import { getPersistedActiveChildId } from "@/hooks/useProfileSwitch";
import { initDb } from "@/db";
import { getChildProfileById } from "@/services/profile/ProfileService";
import {
  cleanupOrphanedDirectories,
  runEviction,
} from "@/services/download/StorageManager";
import { rescheduleAll } from "@/services/notifications/BedtimeScheduler";
import {
  configureNotificationHandler,
  registerFCMToken,
  addNotificationResponseListener,
  addTokenRefreshListener,
  handleColdStartNotification,
} from "@/services/NotificationService";
import {
  differenceInCalendarDays,
  recordAppOpen,
  resetChurnEpisode,
} from "@/services/churn/ChurnGuard";
import { mmkv } from "@/lib/storage";
import { useProfileStore } from "@/stores";

const MMKV_KEY_TZ = "last_known_timezone";

SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  const { setActiveChild } = useProfileStore();
  const lastTzRef = useRef<string>(
    mmkv.getString(MMKV_KEY_TZ) ?? Intl.DateTimeFormat().resolvedOptions().timeZone,
  );

  // Configure foreground notification suppression once on startup
  useEffect(() => {
    configureNotificationHandler();
  }, []);

  // FCM token registration + notification response listeners
  useEffect(() => {
    void registerFCMToken().catch(() => {});
    void handleColdStartNotification().catch(() => {});

    const responseSub = addNotificationResponseListener();
    const tokenSub = addTokenRefreshListener();
    return () => {
      responseSub.remove();
      tokenSub.remove();
    };
  }, []);

  useEffect(() => {
    async function startup() {
      // Initialise SQLite schema (child_profiles table)
      await initDb().catch(() => {});

      // Restore active child from MMKV on app launch (AC: #3)
      // Await the profile load so SplashScreen.hideAsync() fires only after
      // activeChild is set — prevents a flash of the "no profile" UI state.
      const savedId = getPersistedActiveChildId();
      if (savedId) {
        try {
          const profile = await getChildProfileById(savedId);
          if (profile) {
            setActiveChild(profile);
          } else {
            // savedId no longer exists — fall back to first available profile.
            // Use getState() to avoid the stale closure over state.allProfiles
            // (allProfiles is empty at mount time; getState() is always fresh).
            const freshProfiles = useProfileStore.getState().state.allProfiles;
            setActiveChild(freshProfiles[0] ?? null);
          }
        } catch {
          const freshProfiles = useProfileStore.getState().state.allProfiles;
          setActiveChild(freshProfiles[0] ?? null);
        }
      }

      // TODO: load custom fonts here in Story 2.x
      await SplashScreen.hideAsync();
    }
    void startup();

    // Storage housekeeping — fire-and-forget, non-blocking (Story 5.3)
    const savedId = getPersistedActiveChildId();
    cleanupOrphanedDirectories()
      .then(() => runEviction(savedId ?? ""))
      .catch((err: unknown) =>
        console.warn("[StorageManager] launch housekeeping failed:", err),
      );

    // P-5: Persist the initial timezone on first launch so the AppState listener
    // can detect a timezone change even after a cold restart in a new timezone.
    if (!mmkv.getString(MMKV_KEY_TZ)) {
      mmkv.set(MMKV_KEY_TZ, Intl.DateTimeFormat().resolvedOptions().timeZone);
    }

    // Reschedule all bedtime notifications on app start (Story 8.1)
    void rescheduleAll().catch(() => {});

    // Churn tracking: read old timestamp, decide episode reset, record new open
    const now = new Date();
    const lastOpenedAt = mmkv.getString("last_opened_at");
    if (lastOpenedAt) {
      const lastDate = new Date(lastOpenedAt);
      if (!isNaN(lastDate.getTime())) {
        const days = differenceInCalendarDays(now, lastDate);
        if (days < 5) {
          // Returned within 5 days — reset episode so next lapse is fresh
          resetChurnEpisode();
        }
        // If days >= 5, leave churn_episode_shown intact for shouldShowChurnScreen to evaluate
      }
    }
    recordAppOpen(now);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // Timezone change detection + last_opened_at on foreground (AC: Story 8.4)
  useEffect(() => {
    function handleAppState(nextState: AppStateStatus) {
      if (nextState !== "active") return;

      // Always record the foreground open timestamp
      recordAppOpen();

      // Timezone change check → reschedule bedtime notifications
      const currentTz = Intl.DateTimeFormat().resolvedOptions().timeZone;
      if (currentTz !== lastTzRef.current) {
        lastTzRef.current = currentTz;
        mmkv.set(MMKV_KEY_TZ, currentTz);
        void rescheduleAll().catch(() => {});
      }
    }
    const sub = AppState.addEventListener("change", handleAppState);
    return () => sub.remove();
  }, []);

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider style={{ flex: 1 }}>
        <Stack screenOptions={{ headerShown: false }} />
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}
