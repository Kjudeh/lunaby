/**
 * Notification Preferences screen — 5 toggles for parent notification control.
 * marketing defaults OFF; all others default ON.
 */
import { useEffect, useState } from "react";
import {
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  View,
} from "react-native";

import { supabase } from "@/lib/supabase";
import {
  getPreferences,
  updatePreference,
  type NotificationPrefs,
  type NotificationPrefKey,
} from "@/services/notifications/NotificationPreferencesService";

// ── Toggle definitions ────────────────────────────────────────────────────────

interface PrefToggle {
  key: NotificationPrefKey;
  label: string;
  description: string;
}

const PREF_TOGGLES: PrefToggle[] = [
  {
    key: "bedtime_reminders",
    label: "Bedtime Reminders",
    description: "Get a heads-up 30 minutes before and at bedtime",
  },
  {
    key: "badge_achievements",
    label: "Badge Achievements",
    description: "Celebrate when your child earns a new badge",
  },
  {
    key: "new_content_alerts",
    label: "New Stories",
    description: "Know when new stories are added to the library",
  },
  {
    key: "weekly_report",
    label: "Weekly Report",
    description: "A summary of your child's listening week, every Sunday",
  },
  {
    key: "marketing",
    label: "Marketing & Offers",
    description: "News about Lunaby features and special offers",
  },
];

// ── Loading skeleton ──────────────────────────────────────────────────────────

function ToggleSkeleton() {
  return (
    <View testID="prefs-skeleton">
      {PREF_TOGGLES.map((t) => (
        <View key={t.key} style={styles.skeletonRow} />
      ))}
    </View>
  );
}

// ── Toast ─────────────────────────────────────────────────────────────────────

function Toast({
  message,
  type = "success",
}: {
  message: string;
  type?: "success" | "error";
}) {
  return (
    <View
      style={[styles.toast, type === "error" ? styles.toastError : styles.toastSuccess]}
      testID={type === "error" ? "prefs-error-toast" : "prefs-save-toast"}
    >
      <Text style={styles.toastText}>{message}</Text>
    </View>
  );
}

// ── Main screen ───────────────────────────────────────────────────────────────

export default function NotificationPreferencesScreen() {
  type LoadState = "idle" | "loading" | "success" | "error";

  const [loadState, setLoadState] = useState<LoadState>("idle");
  const [prefs, setPrefs] = useState<NotificationPrefs | null>(null);
  const [parentId, setParentId] = useState<string | null>(null);
  const [toast, setToast] = useState<{ message: string; type: "success" | "error" } | null>(null);

  useEffect(() => {
    setLoadState("loading");
    supabase.auth
      .getUser()
      .then(async ({ data }) => {
        const pid = data?.user?.id ?? null;
        setParentId(pid);
        if (!pid) {
          setLoadState("error");
          return;
        }
        const fetched = await getPreferences(pid);
        setPrefs(fetched);
        setLoadState("success");
      })
      .catch(() => setLoadState("error"));
  }, []);

  function showToast(message: string, type: "success" | "error") {
    setToast({ message, type });
    setTimeout(() => setToast(null), 2500);
  }

  async function handleToggle(key: NotificationPrefKey, value: boolean) {
    if (!prefs || !parentId) return;
    const previous = prefs[key];

    // Optimistic update
    setPrefs((p) => (p ? { ...p, [key]: value } : p));

    try {
      await updatePreference(parentId, key, value);
      showToast("Saved", "success");
    } catch {
      // Revert on error
      setPrefs((p) => (p ? { ...p, [key]: previous } : p));
      showToast("Couldn't save, please try again.", "error");
    }
  }

  const isLoading = loadState === "idle" || loadState === "loading";

  return (
    <View style={styles.container} testID="notification-prefs-screen">
      {toast && <Toast message={toast.message} type={toast.type} />}

      {isLoading ? (
        <ScrollView>
          <ToggleSkeleton />
        </ScrollView>
      ) : loadState === "error" ? (
        <View style={styles.errorBanner} testID="prefs-load-error">
          <Text style={styles.errorText}>
            {"Couldn't load preferences. Pull to refresh."}
          </Text>
        </View>
      ) : prefs ? (
        <ScrollView contentContainerStyle={styles.scroll}>
          {PREF_TOGGLES.map((toggle) => (
            <View key={toggle.key} style={styles.row} testID={`pref-row-${toggle.key}`}>
              <View style={styles.rowText}>
                <Text style={styles.rowLabel}>{toggle.label}</Text>
                <Text style={styles.rowDescription}>{toggle.description}</Text>
                {toggle.key === "marketing" && (
                  <Text style={styles.marketingNote} testID="marketing-note">
                    Off by default — we respect your inbox.
                  </Text>
                )}
              </View>
              <Switch
                testID={`pref-switch-${toggle.key}`}
                value={prefs[toggle.key]}
                onValueChange={(v) => void handleToggle(toggle.key, v)}
                trackColor={{ true: "#7C3AED" }}
                thumbColor="#A78BFA"
              />
            </View>
          ))}
        </ScrollView>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { backgroundColor: "#0B0E1A", flex: 1 },
  errorBanner: {
    backgroundColor: "#7F1D1D",
    borderRadius: 10,
    margin: 16,
    padding: 16,
  },
  errorText: { color: "#FCA5A5", fontSize: 14 },
  marketingNote: {
    color: "#6B7280",
    fontSize: 11,
    fontStyle: "italic",
    marginTop: 2,
  },
  row: {
    alignItems: "center",
    borderBottomColor: "#1F2937",
    borderBottomWidth: 1,
    flexDirection: "row",
    justifyContent: "space-between",
    paddingHorizontal: 16,
    paddingVertical: 14,
  },
  rowDescription: { color: "#6B7280", fontSize: 12, marginTop: 2 },
  rowLabel: { color: "#E0E7FF", fontSize: 15, fontWeight: "600" },
  rowText: { flex: 1, marginRight: 12 },
  scroll: { paddingBottom: 40, paddingTop: 8 },
  skeletonRow: {
    backgroundColor: "#111827",
    borderRadius: 8,
    height: 64,
    marginHorizontal: 16,
    marginVertical: 4,
    opacity: 0.5,
  },
  toast: {
    borderRadius: 8,
    margin: 12,
    padding: 12,
    position: "absolute",
    right: 0,
    top: 0,
    zIndex: 100,
  },
  toastError: { backgroundColor: "#7F1D1D" },
  toastSuccess: { backgroundColor: "#14532D" },
  toastText: { color: "#F9FAFB", fontSize: 13 },
});
