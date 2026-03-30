/**
 * Parent Account screen — subscription management section (Story 10.3).
 * Shows plan, next billing date, usage stats, Manage Plan, Restore Purchases.
 * Expiry polling: re-checks entitlement on foreground if last check > 60 min ago.
 */
import { useRouter } from "expo-router";
import { useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  AppState,
  Linking,
  Platform,
  Pressable,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";

import ResubscribePrompt from "@/components/subscription/ResubscribePrompt";
import { SubscriptionService, type SubscriptionStatus } from "@/services/subscriptions/SubscriptionService";
import { useSubscriptionStore } from "@/stores/subscriptionStore";

type LoadState = "loading" | "success" | "error";
type RestoreState = "idle" | "loading" | "success" | "no-sub" | "error";

const ONE_HOUR_MS = 60 * 60 * 1000;

function formatDate(d: Date | null): string {
  if (!d) return "—";
  return d.toLocaleDateString("en-US", {
    month: "long",
    day: "numeric",
    year: "numeric",
  });
}

async function openManagePlan() {
  let url: string;
  if (Platform.OS === "ios") {
    url = "itms-apps://apps.apple.com/account/subscriptions";
  } else if (Platform.OS === "android") {
    url = "https://play.google.com/store/account/subscriptions?package=com.lunaby.app";
  } else {
    // web: Stripe Customer Portal — backend endpoint out of scope for MVP
    return;
  }
  const canOpen = await Linking.canOpenURL(url);
  if (canOpen) {
    await Linking.openURL(url);
  }
}

export default function AccountScreen() {
  const router = useRouter();
  const [loadState, setLoadState] = useState<LoadState>("loading");
  const [status, setStatus] = useState<SubscriptionStatus | null>(null);
  const [restoreState, setRestoreState] = useState<RestoreState>("idle");
  const [showResubscribe, setShowResubscribe] = useState(false);

  const hasPremium = useSubscriptionStore((s) => s.state.hasPremium);
  const lastCheckedAt = useSubscriptionStore((s) => s.state.lastCheckedAt);
  const prevHasPremiumRef = useRef(hasPremium);

  async function loadStatus() {
    setLoadState("loading");
    const s = await SubscriptionService.getSubscriptionStatus();
    setStatus(s);
    setLoadState("success");

    // P-2: Record fetch time so the 60-min foreground guard reflects THIS call,
    // not the last checkCanPlay call (which may have run much earlier).
    useSubscriptionStore.getState().setLastCheckedAt(Date.now());

    // Detect expiry transition: was premium, now not
    if (prevHasPremiumRef.current && !s.isActive) {
      setShowResubscribe(true);
    }
    prevHasPremiumRef.current = s.isActive;
  }

  useEffect(() => {
    void loadStatus();
  }, []);

  // Foreground polling: re-check if last check > 60 min ago
  useEffect(() => {
    const sub = AppState.addEventListener("change", (nextState) => {
      if (nextState !== "active") return;
      const stale = !lastCheckedAt || Date.now() - lastCheckedAt > ONE_HOUR_MS;
      if (stale) {
        void loadStatus();
      }
    });
    return () => sub.remove();
  }, [lastCheckedAt]);

  async function handleRestore() {
    setRestoreState("loading");
    try {
      const info = await SubscriptionService.restorePurchases();
      const active = !!info.entitlements.active["lunaby_premium"];
      setRestoreState(active ? "success" : "no-sub");
      if (active) void loadStatus();
    } catch {
      setRestoreState("error");
    }
  }

  return (
    <SafeAreaView style={styles.container} testID="account-screen">
      <ScrollView contentContainerStyle={styles.content}>
        <Text style={styles.screenTitle}>{"Account"}</Text>

        {/* ── Subscription section ─────────────────────────────────── */}
        <View style={styles.section} testID="subscription-section">
          <Text style={styles.sectionTitle}>{"Subscription"}</Text>

          {loadState === "loading" && (
            <ActivityIndicator
              color="#A78BFA"
              style={styles.loader}
              testID="subscription-loading"
            />
          )}

          {loadState === "error" && (
            <Text style={styles.errorText} testID="subscription-error">
              {"Couldn't load subscription info."}
            </Text>
          )}

          {loadState === "success" && status && (
            <>
              {status.isActive ? (
                <View testID="subscription-active">
                  <Row label="Plan" value={status.planName} />
                  <Row
                    label={status.willRenew ? "Renews" : "Expires"}
                    value={formatDate(status.expiresAt)}
                  />
                  <Text style={styles.cancelNote}>
                    {"To cancel, tap Manage Plan — it takes less than 30 seconds."}
                  </Text>
                </View>
              ) : (
                <View testID="subscription-inactive">
                  <Text style={styles.noSubText}>
                    {"No active subscription."}
                  </Text>
                  <Pressable
                    style={styles.ctaButton}
                    onPress={() => void router.push("/(parent)/subscription")}
                    testID="account-see-plans"
                  >
                    <Text style={styles.ctaText}>{"See Plans"}</Text>
                  </Pressable>
                </View>
              )}

              <View style={styles.actionRow}>
                {status.isActive && (
                  <Pressable
                    style={styles.actionButton}
                    onPress={() => void openManagePlan()}
                    testID="manage-plan-button"
                  >
                    <Text style={styles.actionText}>{"Manage Plan"}</Text>
                  </Pressable>
                )}
                <Pressable
                  style={[styles.actionButton, styles.actionButtonSecondary]}
                  onPress={() => void handleRestore()}
                  disabled={restoreState === "loading"}
                  testID="restore-purchases-button"
                >
                  {restoreState === "loading" ? (
                    <ActivityIndicator color="#A78BFA" size="small" />
                  ) : (
                    <Text style={styles.actionTextSecondary}>
                      {"Restore Purchases"}
                    </Text>
                  )}
                </Pressable>
              </View>

              {restoreState === "success" && (
                <Text style={styles.restoreSuccess} testID="restore-success">
                  {"Subscription restored."}
                </Text>
              )}
              {restoreState === "no-sub" && (
                <Text style={styles.restoreNoSub} testID="restore-no-sub">
                  {"No active subscription found."}
                </Text>
              )}
              {restoreState === "error" && (
                <Text style={styles.restoreError} testID="restore-error">
                  {"Restore failed. Please try again or contact support."}
                </Text>
              )}
            </>
          )}
        </View>

        {/* ── Notifications link ───────────────────────────────────── */}
        <Pressable
          style={styles.navRow}
          onPress={() => void router.push("/(parent)/account/notifications")}
          testID="account-notifications-link"
        >
          <Text style={styles.navRowText}>{"Notification Preferences"}</Text>
          <Text style={styles.navChevron}>{"›"}</Text>
        </Pressable>
      </ScrollView>

      <ResubscribePrompt
        visible={showResubscribe}
        onDismiss={() => setShowResubscribe(false)}
      />
    </SafeAreaView>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.row}>
      <Text style={styles.rowLabel}>{label}</Text>
      <Text style={styles.rowValue}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  actionButton: {
    alignItems: "center",
    backgroundColor: "#7C3AED",
    borderRadius: 10,
    flex: 1,
    marginHorizontal: 4,
    paddingVertical: 10,
  },
  actionButtonSecondary: {
    backgroundColor: "transparent",
    borderColor: "#374151",
    borderWidth: 1,
  },
  actionRow: {
    flexDirection: "row",
    marginTop: 16,
  },
  actionText: { color: "#fff", fontSize: 13, fontWeight: "600" },
  actionTextSecondary: { color: "#9CA3AF", fontSize: 13 },
  cancelNote: {
    color: "#6B7280",
    fontSize: 12,
    lineHeight: 18,
    marginTop: 8,
  },
  container: { backgroundColor: "#0B0E1A", flex: 1 },
  content: { padding: 20, paddingBottom: 40 },
  ctaButton: {
    alignItems: "center",
    backgroundColor: "#7C3AED",
    borderRadius: 12,
    marginTop: 12,
    paddingVertical: 12,
  },
  ctaText: { color: "#fff", fontSize: 15, fontWeight: "700" },
  errorText: { color: "#9CA3AF", fontSize: 14, textAlign: "center" },
  loader: { marginVertical: 16 },
  navChevron: { color: "#6B7280", fontSize: 20 },
  navRow: {
    alignItems: "center",
    borderTopColor: "#1F2937",
    borderTopWidth: 1,
    flexDirection: "row",
    justifyContent: "space-between",
    marginTop: 8,
    paddingVertical: 16,
  },
  navRowText: { color: "#D1D5DB", fontSize: 15 },
  noSubText: { color: "#9CA3AF", fontSize: 14 },
  restoreError: { color: "#F87171", fontSize: 13, marginTop: 8, textAlign: "center" },
  restoreNoSub: { color: "#9CA3AF", fontSize: 13, marginTop: 8, textAlign: "center" },
  restoreSuccess: { color: "#34D399", fontSize: 13, marginTop: 8, textAlign: "center" },
  row: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 8,
  },
  rowLabel: { color: "#9CA3AF", fontSize: 14 },
  rowValue: { color: "#F9FAFB", fontSize: 14, fontWeight: "600" },
  screenTitle: {
    color: "#F9FAFB",
    fontSize: 24,
    fontWeight: "700",
    marginBottom: 24,
  },
  section: {
    backgroundColor: "#111827",
    borderRadius: 14,
    marginBottom: 16,
    padding: 16,
  },
  sectionTitle: {
    color: "#F9FAFB",
    fontSize: 16,
    fontWeight: "700",
    marginBottom: 12,
  },
});
