/**
 * Subscription purchase screen — Family Dream Plan (Story 10.2).
 * No dark patterns: pricing shown upfront, easy dismiss, no countdown timers.
 */
import { useRouter } from "expo-router";
import { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Pressable,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";

import type { PurchasesOffering, PurchasesPackage } from "react-native-purchases";

import { SubscriptionService } from "@/services/subscriptions/SubscriptionService";

type LoadState = "loading" | "success" | "error";

function perNightCost(pkg: PurchasesPackage): string {
  const price = pkg.product.price;
  const currency = pkg.product.currencyCode ?? "USD";
  const perNight = price / 365;
  try {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency,
      minimumFractionDigits: 0,
      maximumFractionDigits: 2,
    }).format(perNight);
  } catch {
    return `$${perNight.toFixed(2)}`;
  }
}

export default function SubscriptionScreen() {
  const router = useRouter();
  const [loadState, setLoadState] = useState<LoadState>("loading");
  const [offering, setOffering] = useState<PurchasesOffering | null>(null);
  const [selectedPkg, setSelectedPkg] = useState<PurchasesPackage | null>(null);
  const [purchasing, setPurchasing] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    void SubscriptionService.getOfferings().then((o) => {
      // P-3: Treat an offering with no packages as an error — showing a success-looking
      // screen with a permanently disabled Subscribe button is worse than an error state.
      const hasPackages = !!o && o.availablePackages.length > 0;
      setOffering(o);
      if (hasPackages) {
        // Pre-select annual package if available
        const annual = o!.availablePackages.find((p) =>
          p.product.identifier.includes("annual"),
        );
        setSelectedPkg(annual ?? o!.availablePackages[0] ?? null);
      }
      setLoadState(hasPackages ? "success" : "error");
    });
  }, []);

  async function handleSubscribe() {
    if (!selectedPkg) return;
    setPurchasing(true);
    setErrorMsg(null);
    const result = await SubscriptionService.purchasePackage(selectedPkg);
    setPurchasing(false);
    if (result.success) {
      router.back();
    } else if (result.error && result.error !== "cancelled") {
      setErrorMsg("Purchase failed. Please try again.");
    }
    // user-cancelled → stay on screen silently
  }

  if (loadState === "loading") {
    return (
      <SafeAreaView style={styles.center} testID="subscription-loading">
        <ActivityIndicator color="#A78BFA" size="large" />
      </SafeAreaView>
    );
  }

  if (loadState === "error" || !offering) {
    return (
      <SafeAreaView style={styles.center} testID="subscription-error">
        <Text style={styles.errorText}>
          {"Couldn't load subscription plans. Please try again later."}
        </Text>
        <Pressable style={styles.dismissButton} onPress={() => router.back()}>
          <Text style={styles.dismissText}>{"Go Back"}</Text>
        </Pressable>
      </SafeAreaView>
    );
  }

  const monthlyPkg = offering.availablePackages.find((p) =>
    p.product.identifier.includes("monthly"),
  );
  const annualPkg = offering.availablePackages.find((p) =>
    p.product.identifier.includes("annual"),
  );

  return (
    <SafeAreaView style={styles.container} testID="subscription-screen">
      <ScrollView contentContainerStyle={styles.content}>
        <Pressable style={styles.closeButton} onPress={() => router.back()} testID="subscription-close">
          <Text style={styles.closeText}>✕</Text>
        </Pressable>

        <Text style={styles.heading}>{"Unlock the Full Library"}</Text>
        <Text style={styles.subheading}>{"Family Dream Plan"}</Text>

        <View style={styles.benefitsList}>
          {[
            "Access to every bedtime story",
            "Bilingual story modes",
            "Vocabulary spotlight cards",
            "Language calendar scheduler",
            "New stories added every week",
          ].map((b) => (
            <Text key={b} style={styles.benefit}>
              {"✓  " + b}
            </Text>
          ))}
        </View>

        <Text style={styles.planHeading}>{"Choose Your Plan"}</Text>

        <View style={styles.plansRow}>
          {monthlyPkg && (
            <Pressable
              style={[
                styles.planCard,
                selectedPkg?.identifier === monthlyPkg.identifier &&
                  styles.planCardSelected,
              ]}
              onPress={() => setSelectedPkg(monthlyPkg)}
              testID="plan-monthly"
            >
              <Text style={styles.planLabel}>{"Monthly"}</Text>
              <Text style={styles.planPrice}>
                {monthlyPkg.product.priceString}
              </Text>
              <Text style={styles.planPer}>{"/month"}</Text>
            </Pressable>
          )}

          {annualPkg && (
            <Pressable
              style={[
                styles.planCard,
                selectedPkg?.identifier === annualPkg.identifier &&
                  styles.planCardSelected,
              ]}
              onPress={() => setSelectedPkg(annualPkg)}
              testID="plan-annual"
            >
              <View style={styles.bestValueBadge}>
                <Text style={styles.bestValueText}>{"Best value"}</Text>
              </View>
              <Text style={styles.planLabel}>{"Annual"}</Text>
              <Text style={styles.planPrice}>
                {annualPkg.product.priceString}
              </Text>
              <Text style={styles.planPer}>{"/year"}</Text>
              <Text style={styles.perNight}>
                {perNightCost(annualPkg) + " per night"}
              </Text>
            </Pressable>
          )}
        </View>

        {errorMsg && (
          <Text style={styles.purchaseError} testID="purchase-error">
            {errorMsg}
          </Text>
        )}

        <Pressable
          style={[styles.ctaButton, purchasing && styles.ctaButtonDisabled]}
          onPress={() => { void handleSubscribe(); }}
          disabled={purchasing || !selectedPkg}
          testID="subscribe-button"
        >
          {purchasing ? (
            <ActivityIndicator color="#fff" size="small" />
          ) : (
            <Text style={styles.ctaText}>{"Subscribe"}</Text>
          )}
        </Pressable>

        <Text style={styles.legalNote}>
          {"Cancel anytime in App Store / Google Play settings."}
        </Text>

        <Pressable style={styles.dismissButton} onPress={() => router.back()} testID="subscription-dismiss">
          <Text style={styles.dismissText}>{"Maybe Later"}</Text>
        </Pressable>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  benefit: {
    color: "#D1D5DB",
    fontSize: 14,
    lineHeight: 22,
  },
  benefitsList: {
    gap: 4,
    marginBottom: 28,
    marginTop: 8,
  },
  bestValueBadge: {
    backgroundColor: "#7C3AED",
    borderRadius: 6,
    marginBottom: 6,
    paddingHorizontal: 8,
    paddingVertical: 2,
    alignSelf: "center",
  },
  bestValueText: { color: "#fff", fontSize: 10, fontWeight: "700" },
  center: {
    alignItems: "center",
    backgroundColor: "#0B0E1A",
    flex: 1,
    justifyContent: "center",
    padding: 24,
  },
  closeButton: { alignSelf: "flex-end", padding: 8 },
  closeText: { color: "#9CA3AF", fontSize: 18 },
  container: { backgroundColor: "#0B0E1A", flex: 1 },
  content: { padding: 24, paddingBottom: 40 },
  ctaButton: {
    alignItems: "center",
    backgroundColor: "#7C3AED",
    borderRadius: 14,
    marginTop: 24,
    paddingHorizontal: 40,
    paddingVertical: 16,
  },
  ctaButtonDisabled: { opacity: 0.6 },
  ctaText: { color: "#fff", fontSize: 16, fontWeight: "700" },
  dismissButton: { alignItems: "center", marginTop: 16, paddingVertical: 8 },
  dismissText: { color: "#6B7280", fontSize: 14 },
  errorText: {
    color: "#9CA3AF",
    fontSize: 16,
    marginBottom: 24,
    textAlign: "center",
  },
  heading: {
    color: "#F9FAFB",
    fontSize: 26,
    fontWeight: "700",
    marginBottom: 4,
    textAlign: "center",
  },
  legalNote: {
    color: "#6B7280",
    fontSize: 12,
    marginTop: 12,
    textAlign: "center",
  },
  perNight: { color: "#A78BFA", fontSize: 11, marginTop: 2, textAlign: "center" },
  planCard: {
    alignItems: "center",
    backgroundColor: "#1A1D2E",
    borderColor: "#374151",
    borderRadius: 14,
    borderWidth: 2,
    flex: 1,
    marginHorizontal: 6,
    paddingVertical: 16,
    paddingHorizontal: 12,
  },
  planCardSelected: { borderColor: "#7C3AED" },
  planHeading: {
    color: "#F9FAFB",
    fontSize: 16,
    fontWeight: "600",
    marginBottom: 12,
  },
  planLabel: { color: "#9CA3AF", fontSize: 13, marginBottom: 4 },
  planPer: { color: "#6B7280", fontSize: 12 },
  planPrice: {
    color: "#F9FAFB",
    fontSize: 22,
    fontWeight: "700",
  },
  plansRow: { flexDirection: "row", justifyContent: "space-between" },
  purchaseError: {
    color: "#F87171",
    fontSize: 13,
    marginTop: 12,
    textAlign: "center",
  },
  subheading: {
    color: "#A78BFA",
    fontSize: 16,
    fontWeight: "600",
    marginBottom: 20,
    textAlign: "center",
  },
});
